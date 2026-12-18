import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { prisma } from "@/lib/prisma";
import { hashDownloadToken } from "@/lib/download-token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const DIGITAL_BOOKS: Record<
  string,
  { publicId: string; filename: string }
> = {
  "understanding-external-reflections": {
    publicId: "Understanding_External_Reflections_eBook_l2hjrp",
    filename: "Understanding-External-Reflections.pdf",
  },
  "abundance-abounds": {
    publicId: "Abundance_Abounds_eBook_dgxjwm",
    filename: "Abundance-Abounds.pdf",
  },
  "finding-greatest-joy": {
    publicId: "Finding_Greatest_Joy_eBook_xj3dfd",
    filename: "Finding-Greatest-Joy.pdf",
  },
};

function getEntitledBooks(productName: string): string[] {
  if (productName.startsWith("digital:")) {
    return productName
      .slice("digital:".length)
      .split(",")
      .filter((book) => book in DIGITAL_BOOKS);
  }

  // Backward compatibility for the original Book 1 eBook purchase.
  if (
    productName ===
    "Understanding External Reflections — Instant eBook"
  ) {
    return ["understanding-external-reflections"];
  }

  return [];
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const token = url.searchParams.get("token");
    const requestedBook =
      url.searchParams.get("book") ??
      "understanding-external-reflections";

    if (
      !token ||
      !/^[a-f0-9]{64}$/i.test(token) ||
      !(requestedBook in DIGITAL_BOOKS)
    ) {
      return new NextResponse("Invalid or expired download link.", {
        status: 404,
      });
    }

    const purchase = await prisma.purchase.findUnique({
      where: {
        downloadTokenHash: hashDownloadToken(token),
      },
    });

    if (
      !purchase ||
      purchase.paymentStatus !== "paid" ||
      !purchase.downloadExpiresAt ||
      purchase.downloadExpiresAt <= new Date()
    ) {
      return new NextResponse("Invalid or expired download link.", {
        status: 404,
      });
    }

    const entitledBooks = getEntitledBooks(purchase.productName);

    if (!entitledBooks.includes(requestedBook)) {
      return new NextResponse("This purchase does not include that book.", {
        status: 403,
      });
    }

    const book = DIGITAL_BOOKS[requestedBook];

    const downloadUrl = cloudinary.utils.private_download_url(
      book.publicId,
      "pdf",
      {
        resource_type: "raw",
        type: "upload",
        expires_at: Math.floor(Date.now() / 1000) + 60,
        attachment: true,
      }
    );

    const upstream = await fetch(downloadUrl, {
      cache: "no-store",
      redirect: "follow",
    });

    if (!upstream.ok || !upstream.body) {
      console.error(
        "Cloudinary PDF retrieval failed:",
        requestedBook,
        upstream.status
      );

      return new NextResponse("Download temporarily unavailable.", {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      });
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${book.filename}"`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Secure PDF delivery failed:", error);

    return new NextResponse("Download temporarily unavailable.", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}