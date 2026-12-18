import { NextResponse } from "next/server";
import { Resend } from "resend";
import { prisma } from "@/lib/prisma";
import { createHash, randomUUID } from "node:crypto";

export const runtime = "nodejs";

const META_PIXEL_ID = "1057775080418962";
const PREVIEW_PDF_URL = process.env.FREE_CHAPTER_PDF_URL;

function hashEmail(email: string): string {
  return createHash("sha256")
    .update(email.trim().toLowerCase())
    .digest("hex");
}

async function sendMetaLeadEvent({
  email,
  eventSourceUrl,
  request,
}: {
  email: string;
  eventSourceUrl: string;
  request: Request;
}): Promise<void> {
  const accessToken = process.env.META_CONVERSIONS_API_TOKEN;

  if (!accessToken) {
    console.error("Meta Conversions API token is not configured.");
    return;
  }

  try {
    const response = await fetch(
      `https://graph.facebook.com/v26.0/${META_PIXEL_ID}/events?access_token=${encodeURIComponent(accessToken)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          data: [
            {
              event_name: "Lead",
              event_time: Math.floor(Date.now() / 1000),
              event_id: `lead_${randomUUID()}`,
              action_source: "website",
              event_source_url: eventSourceUrl,
              user_data: {
                em: [hashEmail(email)],
                client_ip_address:
                  request.headers
                    .get("x-forwarded-for")
                    ?.split(",")[0]
                    ?.trim(),
                client_user_agent:
                  request.headers.get("user-agent") ?? undefined,
              },
            },
          ],
        }),
        cache: "no-store",
      }
    );

    if (!response.ok) {
      console.error(
        "Meta Lead event failed:",
        response.status,
        await response.text()
      );
      return;
    }

    const result = await response.json();

    console.info(
      "Meta Lead event accepted:",
      result.events_received
    );
  } catch (error) {
    console.error("Meta Lead event request failed:", error);
  }
}

function redirectToPage(origin: string, error?: string) {
  const path = error ? "/free-chapter" : "/free-chapter/thank-you";
  const url = new URL(path, origin);

  if (error) {
    url.searchParams.set("error", error);
  }

  return NextResponse.redirect(url, 303);
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}

export async function POST(request: Request) {
  const origin = new URL(request.url).origin;

  try {
    const formData = await request.formData();

    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "")
      .trim()
      .toLowerCase();

    const marketingConsent =
      formData.get("marketingConsent") === "yes";

    const website = String(formData.get("website") ?? "").trim();

    if (website) {
      return redirectToPage(origin);
    }

    if (
      !name ||
      name.length > 100 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      email.length > 254
    ) {
      return redirectToPage(origin, "invalid");
    }

    if (!process.env.RESEND_API_KEY || !PREVIEW_PDF_URL) {
      console.error(
        "Missing RESEND_API_KEY or FREE_CHAPTER_PDF_URL."
      );
      return redirectToPage(origin, "unavailable");
    }

    const now = new Date();

    const existing = await prisma.reader.findUnique({
      where: { email },
    });

    if (!existing) {
      await prisma.reader.create({
        data: {
          name,
          email,
          consent: marketingConsent,
          consentedAt: marketingConsent ? now : null,
          source: marketingConsent
            ? "free-chapter-preview"
            : "free-chapter-download",
          sequenceStep: 0,
          nextEmailAt: marketingConsent
            ? new Date(now.getTime() + 24 * 60 * 60 * 1000)
            : null,
        },
      });
    } else if (
      marketingConsent &&
      (!existing.consent || existing.unsubscribedAt)
    ) {
      // A new explicit opt-in can enroll a previously unsubscribed reader.
      await prisma.reader.update({
        where: { email },
        data: {
          name,
          consent: true,
          consentedAt: now,
          unsubscribedAt: null,
          source: "free-chapter-preview",
          sequenceStep: 0,
          nextEmailAt: new Date(
            now.getTime() + 24 * 60 * 60 * 1000
          ),
        },
      });
    } else if (
      existing.source === "free-chapter-download" &&
      marketingConsent
    ) {
      // Upgrade a previous download-only record after explicit consent.
      await prisma.reader.update({
        where: { email },
        data: {
          name,
          consent: true,
          consentedAt: now,
          source: "free-chapter-preview",
          sequenceStep: 0,
          nextEmailAt: new Date(
            now.getTime() + 24 * 60 * 60 * 1000
          ),
        },
      });
    }
    // Existing active subscribers retain their current source and sequence.

    const safeName = escapeHtml(name);
    const safePdfUrl = escapeHtml(PREVIEW_PDF_URL);

    const resend = new Resend(process.env.RESEND_API_KEY);

    const { error } = await resend.emails.send({
      from: "Awakened Perspective Press <noreply@awakenedperspectivepress.com>",
      to: [email],
      replyTo: "hello@awakenedperspectivepress.com",
      subject: "Your Free Reading Preview Is Here",
      text: [
        `Hi ${name},`,
        "",
        "Thank you for requesting the free reading preview from Understanding External Reflections.",
        "",
        "Your preview includes the complete introduction, Before You Begin, and Chapter One, The Mirror.",
        "",
        "Download your reading preview here:",
        PREVIEW_PDF_URL,
        "",
        "I hope these pages offer a perspective worth exploring.",
        "",
        "Warm regards,",
        "Gary Walker",
        "Awakened Perspective Press",
      ].join("\n"),
      html: `
        <div style="font-family:Arial,sans-serif;line-height:1.75;color:#243447;max-width:620px;margin:0 auto;padding:24px">
          <div style="background:#102a43;padding:28px 24px;text-align:center;border-radius:8px 8px 0 0">
            <p style="color:#f2c66d;letter-spacing:2px;font-size:12px;margin:0 0 10px">
              AWAKENED PERSPECTIVE PRESS
            </p>
            <h1 style="color:#ffffff;font-size:27px;margin:0">
              Your Reading Preview Is Here
            </h1>
          </div>
          <div style="border:1px solid #e5e7eb;border-top:0;padding:28px 24px;border-radius:0 0 8px 8px">
            <p>Hi ${safeName},</p>
            <p>
              Thank you for requesting the free reading preview from
              <em>Understanding External Reflections</em>.
            </p>
            <p>
              Your preview includes the complete introduction,
              <strong>Before You Begin</strong>, and Chapter One,
              <strong>The Mirror</strong>.
            </p>
            <p style="margin:28px 0;text-align:center">
              <a href="${safePdfUrl}"
                 style="display:inline-block;background:#102a43;color:#ffffff;text-decoration:none;padding:14px 24px;border-radius:5px;font-weight:bold">
                Read Your Free Preview
              </a>
            </p>
            <p>I hope these pages offer a perspective worth exploring.</p>
            <p style="margin-top:28px">
              Warm regards,<br />
              <strong>Gary Walker</strong><br />
              Awakened Perspective Press
            </p>
          </div>
        </div>
      `,
    });

    if (error) {
      console.error("Free chapter email delivery failed:", error);
      return redirectToPage(origin, "delivery");
    }

    // Track a successful free-chapter request with Meta.
    await sendMetaLeadEvent({
      email,
      eventSourceUrl: `${origin}/free-chapter`,
      request,
    });

    return redirectToPage(origin);
  } catch (error) {
    console.error("Free chapter signup failed:", error);
    return redirectToPage(origin, "unavailable");
  }
}