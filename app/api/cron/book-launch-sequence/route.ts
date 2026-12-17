import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendSequenceEmail } from "@/lib/book-launch-sequence";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const BATCH_SIZE = 25;
const RETRY_DELAY_MS = 10 * 60 * 1000;

const NEXT_EMAIL_DELAY_BY_STEP_MS = [
  3 * 24 * 60 * 60 * 1000,
  3 * 24 * 60 * 60 * 1000,
  3 * 24 * 60 * 60 * 1000,
  2 * 24 * 60 * 60 * 1000,
  2 * 24 * 60 * 60 * 1000,
  2 * 24 * 60 * 60 * 1000,
  3 * 24 * 60 * 60 * 1000,
] as const;

type ProcessingResults = {
  checked: number;
  sent: number;
  skipped: number;
  failed: number;
};

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    return NextResponse.json(
      { success: false, error: "Cron endpoint is not configured." },
      { status: 500 }
    );
  }

  if (request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  try {
    const now = new Date();

    const dueReaders = await prisma.reader.findMany({
      where: {
        consent: true,
        unsubscribedAt: null,
        source: { not: "free-chapter-preview" },
        nextEmailAt: { lte: now },
        sequenceStep: { gte: 0, lt: 8 },
      },
      orderBy: { nextEmailAt: "asc" },
      take: BATCH_SIZE,
      select: {
        id: true,
        name: true,
        email: true,
        sequenceStep: true,
        nextEmailAt: true,
      },
    });

    const results: ProcessingResults = {
      checked: dueReaders.length,
      sent: 0,
      skipped: 0,
      failed: 0,
    };

    for (const reader of dueReaders) {
      const claimTime = new Date();
      const claimUntil = new Date(claimTime.getTime() + RETRY_DELAY_MS);

      const claimed = await prisma.reader.updateMany({
        where: {
          id: reader.id,
          consent: true,
          unsubscribedAt: null,
          source: { not: "free-chapter-preview" },
          sequenceStep: reader.sequenceStep,
          nextEmailAt: {
            equals: reader.nextEmailAt,
            lte: claimTime,
          },
        },
        data: { nextEmailAt: claimUntil },
      });

      if (claimed.count !== 1) {
        results.skipped += 1;
        continue;
      }

      try {
        const purchase = await prisma.purchase.findFirst({
          where: {
            email: { equals: reader.email, mode: "insensitive" },
            paymentStatus: "paid",
          },
          select: { id: true },
        });

        if (purchase) {
          await prisma.reader.updateMany({
            where: {
              id: reader.id,
              source: { not: "free-chapter-preview" },
              sequenceStep: reader.sequenceStep,
              nextEmailAt: claimUntil,
            },
            data: { sequenceStep: 8, nextEmailAt: null },
          });

          results.skipped += 1;
          continue;
        }

        const currentReader = await prisma.reader.findUnique({
          where: { id: reader.id },
          select: {
            consent: true,
            unsubscribedAt: true,
            source: true,
            sequenceStep: true,
            nextEmailAt: true,
          },
        });

        if (
          !currentReader ||
          !currentReader.consent ||
          currentReader.unsubscribedAt ||
          currentReader.source === "free-chapter-preview" ||
          currentReader.sequenceStep !== reader.sequenceStep ||
          currentReader.nextEmailAt?.getTime() !== claimUntil.getTime()
        ) {
          results.skipped += 1;
          continue;
        }

        const latestPurchase = await prisma.purchase.findFirst({
          where: {
            email: { equals: reader.email, mode: "insensitive" },
            paymentStatus: "paid",
          },
          select: { id: true },
        });

        if (latestPurchase) {
          await prisma.reader.updateMany({
            where: {
              id: reader.id,
              source: { not: "free-chapter-preview" },
              sequenceStep: reader.sequenceStep,
              nextEmailAt: claimUntil,
            },
            data: { sequenceStep: 8, nextEmailAt: null },
          });

          results.skipped += 1;
          continue;
        }

        const { error, data } = await sendSequenceEmail({
          name: reader.name,
          email: reader.email,
          step: reader.sequenceStep,
        });

        if (error) {
          console.error("Sequence email failed:", error);

          await prisma.reader.updateMany({
            where: {
              id: reader.id,
              consent: true,
              unsubscribedAt: null,
              source: { not: "free-chapter-preview" },
              sequenceStep: reader.sequenceStep,
              nextEmailAt: claimUntil,
            },
            data: {
              nextEmailAt: new Date(Date.now() + RETRY_DELAY_MS),
            },
          });

          results.failed += 1;
          continue;
        }

        const nextStep = reader.sequenceStep + 1;

        const advanced = await prisma.reader.updateMany({
          where: {
            id: reader.id,
            consent: true,
            unsubscribedAt: null,
            source: { not: "free-chapter-preview" },
            sequenceStep: reader.sequenceStep,
            nextEmailAt: claimUntil,
          },
          data: {
            sequenceStep: nextStep,
            nextEmailAt:
              nextStep < 8
                ? new Date(
                    Date.now() +
                      NEXT_EMAIL_DELAY_BY_STEP_MS[reader.sequenceStep]
                  )
                : null,
          },
        });

        console.info(
          `Book launch email ${reader.sequenceStep} accepted for ${reader.id}:`,
          data?.id
        );

        if (advanced.count === 1) {
          results.sent += 1;
        } else {
          results.skipped += 1;
          console.warn(
            `Email accepted, but sequence state was not advanced for ${reader.id}.`
          );
        }
      } catch (error) {
        console.error(`Sequence processing failed for ${reader.id}:`, error);
        results.failed += 1;

        try {
          await prisma.reader.updateMany({
            where: {
              id: reader.id,
              consent: true,
              unsubscribedAt: null,
              source: { not: "free-chapter-preview" },
              sequenceStep: reader.sequenceStep,
              nextEmailAt: claimUntil,
            },
            data: {
              nextEmailAt: new Date(Date.now() + RETRY_DELAY_MS),
            },
          });
        } catch (retryError) {
          console.error("Could not schedule retry:", retryError);
        }
      }
    }

    return NextResponse.json({ success: true, ...results });
  } catch (error) {
    console.error("Book launch email cron failed:", error);

    return NextResponse.json(
      { success: false, error: "Failed to process scheduled emails." },
      { status: 500 }
    );
  }
}