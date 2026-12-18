import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";

export const metadata: Metadata = {
  title: "Your Free Reading Preview Is on Its Way | Gary Walker",
  robots: { index: false, follow: false },
};

export default function FreeChapterThankYouPage() {
  return (
    <main className="min-h-screen bg-[#071b33] px-5 py-16 text-white sm:px-8">
      <div className="mx-auto max-w-4xl text-center">
        <Link href="/" className="inline-flex items-center gap-3">
          <Image
            src="/app-logo-hero.png"
            alt="Awakened Perspective Press"
            width={76}
            height={48}
            className="h-12 w-[76px] object-contain"
          />
          <span className="font-serif text-xl font-bold">
            Awakened Perspective Press
          </span>
        </Link>

        <p className="mt-16 text-xs font-bold uppercase tracking-[.3em] text-amber-300">
          Thank you for beginning the journey
        </p>

        <h1 className="mt-6 font-serif text-4xl font-semibold sm:text-6xl">
          Your Reading Preview Is on Its Way.
        </h1>

        <p className="mx-auto mt-7 max-w-2xl text-lg leading-8 text-slate-300">
          Check your inbox for an email from Awakened Perspective Press.
          It contains your complimentary introduction and Chapter One
          of <em>Understanding External Reflections</em>.
        </p>

        <p className="mt-4 text-sm text-slate-400">
          If it doesn't appear shortly, check your spam or promotions folder.
        </p>

        <div className="mt-16 border-t border-white/10 pt-12">
          <p className="text-xs font-bold uppercase tracking-[.3em] text-amber-300">
            Continue the journey
          </p>

          <h2 className="mt-5 font-serif text-3xl font-semibold sm:text-4xl">
            Conversations With My Inner Being
          </h2>

          <p className="mx-auto mt-5 max-w-2xl leading-8 text-slate-300">
            One conversation. Three books. A continuing exploration
            of perspective, abundance, and joy.
          </p>

          <div className="mx-auto mt-10 max-w-md">
            <Image
              src="/conversations-with-my-inner-being-hero.png"
              alt="Conversations With My Inner Being book collection"
              width={1200}
              height={800}
              className="h-auto w-full rounded-2xl object-cover"
            />
          </div>

          <p className="mt-8 text-sm font-semibold uppercase tracking-wider text-amber-200">
            Get all three digital books for $14.99
          </p>

          <Link
            href="/digital-collection"
            className="mt-5 inline-flex items-center justify-center rounded-full bg-amber-300 px-8 py-4 font-bold text-[#071b33] transition hover:bg-amber-200"
          >
            Get the Complete Digital Collection
          </Link>

          <p className="mt-4 text-xs text-slate-400">
            Or explore the individual eBooks, each available for $7.99.
          </p>
        </div>

        <p className="mt-16 text-sm text-slate-400">
          Love. Investigate. Venture. Enjoy.
        </p>

        <Link
          href="/"
          className="mt-5 inline-block text-sm text-amber-200 underline"
        >
          Return to Awakened Perspective Press
        </Link>
      </div>
    </main>
  );
}