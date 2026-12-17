import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendFreeChapterSequenceEmail } from "@/lib/free-chapter-sequence";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const EMAIL_INTERVAL_DAYS = [2, 2, 3, 3, 3];

export async function GET(request: Request) {
  const authorization = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || authorization !== `Bearer ${cronSecret}`) {
    return NextResponse.json(
      { error: "Unauthorized." },
      { status: 401 }
    );
  }

  const now = new Date();

  try {
    const dueReaders = await prisma.reader.findMany({
      where: {
        source: "free-chapter-preview",
        consent: true,
        unsubscribedAt: null,
        nextEmailAt: { lte: now },
        sequenceStep: { gte: 0, lt: 6 },
      },
      select: {
        id: true,
        name: true,
        email: true,
        sequenceStep: true,
        nextEmailAt: true,
      },
      take: 50,
      orderBy: { nextEmailAt: "asc" },
    });

    let sent = 0;
    let skipped = 0;
    let failed = 0;

    for (const reader of dueReaders) {
      if (reader.sequenceStep >= 6) {
        skipped++;
        continue;
      }

      // Atomically claim this email so overlapping cron runs
      // cannot send the same sequence step simultaneously.
      const claimed = await prisma.reader.updateMany({
        where: {
          id: reader.id,
          source: "free-chapter-preview",
          consent: true,
          unsubscribedAt: null,
          sequenceStep: reader.sequenceStep,
          nextEmailAt: reader.nextEmailAt,
        },
        data: {
          nextEmailAt: new Date(Date.now() + 10 * 60 * 1000),
        },
      });

      if (claimed.count !== 1) {
        skipped++;
        continue;
      }

      try {
        // Stop the sequence if the reader has purchased a book.
        const existingPurchase = await prisma.purchase.findFirst({
          where: {
            email: {
              equals: reader.email,
              mode: "insensitive",
            },
            paymentStatus: "paid",
          },
          select: { id: true },
        });

        if (existingPurchase) {
          await prisma.reader.updateMany({
            where: {
              id: reader.id,
              source: "free-chapter-preview",
            },
            data: {
              sequenceStep: 6,
              nextEmailAt: null,
            },
          });

          skipped++;
          continue;
        }

        // Verify consent and purchase status again immediately
        // before sending the email.
        const currentReader = await prisma.reader.findFirst({
          where: {
            id: reader.id,
            source: "free-chapter-preview",
            consent: true,
            unsubscribedAt: null,
          },
        });

        if (
          !currentReader ||
          currentReader.sequenceStep !== reader.sequenceStep
        ) {
          skipped++;
          continue;
        }

        const purchaseBeforeSend = await prisma.purchase.findFirst({
          where: {
            email: {
              equals: reader.email,
              mode: "insensitive",
            },
            paymentStatus: "paid",
          },
          select: { id: true },
        });

        if (purchaseBeforeSend) {
          await prisma.reader.updateMany({
            where: {
              id: reader.id,
              source: "free-chapter-preview",
            },
            data: {
              sequenceStep: 6,
              nextEmailAt: null,
            },
          });

          skipped++;
          continue;
        }

        await sendFreeChapterSequenceEmail({
          name: reader.name,
          email: reader.email,
          step: reader.sequenceStep,
        });

        const nextStep = reader.sequenceStep + 1;

        const nextEmailAt =
          nextStep < 6
            ? new Date(
                Date.now() +
                  EMAIL_INTERVAL_DAYS[reader.sequenceStep] *
                    24 *
                    60 *
                    60 *
                    1000
              )
            : null;

        await prisma.reader.updateMany({
          where: {
            id: reader.id,
            source: "free-chapter-preview",
            sequenceStep: reader.sequenceStep,
          },
          data: {
            sequenceStep: nextStep,
            nextEmailAt,
          },
        });

        sent++;
      } catch (error) {
        console.error(
          `Free chapter email failed for ${reader.email}:`,
          error
        );

        // Retry the same sequence step in 10 minutes.
        await prisma.reader.updateMany({
          where: {
            id: reader.id,
            source: "free-chapter-preview",
            sequenceStep: reader.sequenceStep,
          },
          data: {
            nextEmailAt: new Date(
              Date.now() + 10 * 60 * 1000
            ),
          },
        });

        failed++;
      }
    }

    return NextResponse.json({
      success: true,
      processed: dueReaders.length,
      sent,
      skipped,
      failed,
    });
  } catch (error) {
    console.error("Free chapter sequence cron failed:", error);

    return NextResponse.json(
      { error: "Unable to process free chapter sequence." },
      { status: 500 }
    );
  }
}