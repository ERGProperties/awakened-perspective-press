import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyFreeChapterUnsubscribeToken } from "@/lib/free-chapter-sequence";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function responsePage(title: string, message: string, status = 200) {
  return new NextResponse(
    `<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${title} | Awakened Perspective Press</title>
      </head>
      <body style="margin:0;background:#071b33;color:#fff;font-family:Arial,sans-serif">
        <main style="max-width:620px;margin:12vh auto;padding:32px;text-align:center">
          <p style="color:#f2c66d;letter-spacing:2px;font-size:12px">AWAKENED PERSPECTIVE PRESS</p>
          <h1 style="font-family:Georgia,serif">${title}</h1>
          <p style="line-height:1.8;color:#cbd5e1">${message}</p>
          <a href="/" style="display:inline-block;margin-top:20px;color:#f2c66d">Visit our website</a>
        </main>
      </body>
    </html>`,
    {
      status,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    }
  );
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const email = (url.searchParams.get("email") || "").trim().toLowerCase();
  const token = url.searchParams.get("token") || "";

  if (
    !email ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !verifyFreeChapterUnsubscribeToken(email, token)
  ) {
    return responsePage(
      "Unsubscribe link unavailable",
      "This link could not be verified. Please contact hello@awakenedperspectivepress.com for assistance.",
      400
    );
  }

  await prisma.reader.updateMany({
    where: {
      email,
      source: "free-chapter-preview",
    },
    data: {
      consent: false,
      unsubscribedAt: new Date(),
      nextEmailAt: null,
    },
  });

  return responsePage(
    "You've been unsubscribed",
    "You will no longer receive the free-chapter reflections and promotional emails. Your requested reading preview remains yours to keep."
  );
}