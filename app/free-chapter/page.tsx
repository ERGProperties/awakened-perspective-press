import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Download,
  Sparkles,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Read the First Chapter Free | Gary Walker",
  description:
    "Discover Understanding External Reflections by Gary Walker. Receive the complete introduction and first chapter, The Mirror, free.",
  alternates: {
    canonical: "https://awakenedperspectivepress.com/free-chapter",
  },
  openGraph: {
    title: "What If Your Reality Is a Reflection?",
    description:
      "Explore a different perspective. Read the introduction and first chapter of Understanding External Reflections free.",
    url: "https://awakenedperspectivepress.com/free-chapter",
    siteName: "Awakened Perspective Press",
    type: "website",
    images: [
      {
        url: "/understanding-external-reflections-mockup.png",
        alt: "Understanding External Reflections by Gary Walker",
      },
    ],
  },
};

export default function FreeChapterPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#071b33] text-white">

      {/* HEADER */}
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/app-logo-hero.png"
              alt="Awakened Perspective Press"
              width={76}
              height={48}
              className="h-12 w-[76px] object-contain"
            />
            <div className="leading-none">
              <p className="font-serif text-xl font-bold">
                Awakened
              </p>
              <p className="mt-1 text-[9px] font-bold uppercase tracking-[.28em] text-amber-300">
                Perspective Press
              </p>
            </div>
          </Link>

          <Link
            href="/contact"
            className="text-sm font-semibold text-slate-300 hover:text-amber-200"
          >
            Contact
          </Link>
        </div>
      </header>

      {/* HERO */}
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <Image
            src="/conversations-with-my-inner-being-hero.png"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#071b33] via-[#071b33]/90 to-[#071b33]/65" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#071b33] via-transparent to-[#071b33]/30" />
        </div>

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1.05fr_.95fr]">

          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[.3em] text-amber-300">
              A reading experience by Gary Walker
            </p>

            <h1 className="mt-7 font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
              What If Your Reality Is
              <span className="block text-amber-300">
                Reflecting Something
              </span>
              You Haven't Yet Recognized?
            </h1>

            <p className="mt-7 font-serif text-2xl leading-relaxed text-white sm:text-3xl">
              A different perspective can change the way you experience life.
            </p>

            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">
              What if the circumstances you encounter aren't simply
              obstacles to overcome? What if they offer an opportunity
              to understand yourself, your beliefs, and the way you
              experience the world around you?
            </p>

            <p className="mt-5 leading-8 text-slate-300">
              Discover a different way of looking at life through an
              unconventional conversation about perspective, awareness,
              manifestation, and the relationship between our inner
              world and external experiences.
            </p>

            <a
              href="#get-free-chapter"
              className="mt-9 inline-flex items-center justify-center gap-2 rounded-full bg-amber-300 px-8 py-4 font-bold text-[#071b33] transition hover:bg-amber-200"
            >
              <BookOpen className="h-5 w-5" />
              Read the First Chapter Free
              <ArrowRight className="h-4 w-4" />
            </a>

            <p className="mt-5 text-sm text-slate-400">
              No purchase necessary. Just an invitation to explore.
            </p>
          </div>

          <div className="mx-auto w-full max-w-[500px]">
            <Image
              src="/understanding-external-reflections-mockup.png"
              alt="Understanding External Reflections by Gary Walker"
              width={600}
              height={800}
              priority
              className="h-auto w-full object-contain drop-shadow-2xl"
              sizes="(max-width: 1024px) 100vw, 500px"
            />
          </div>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="border-y border-white/10 bg-[#0b223b] px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-4xl text-center">

          <p className="text-xs font-bold uppercase tracking-[.3em] text-amber-300">
            Before you begin
          </p>

          <h2 className="mt-5 font-serif text-3xl font-semibold sm:text-5xl">
            The Beginning of a Different Conversation
          </h2>

          <p className="mt-7 text-lg leading-8 text-slate-300">
            Understanding External Reflections began with questions
            about life, reality, manifestation, consciousness, and
            why sometimes something changes within us long before
            we see evidence of that change in our external world.
          </p>

          <p className="mt-5 text-lg leading-8 text-slate-300">
            What began as a conversation became an exploration of
            perspective, belief, awareness, and the possibility that
            our experiences might reveal something worth understanding.
          </p>

          <p className="mt-5 text-lg leading-8 text-slate-300">
            This isn't a book of definitive answers or a formula
            for controlling life. It's an invitation to question familiar
            assumptions and discover what becomes possible when
            we begin seeing differently.
          </p>

          <div className="mt-10 rounded-2xl border border-amber-300/20 bg-amber-300/[.06] p-7">
            <p className="font-serif text-2xl italic leading-relaxed text-amber-200">
              "Maybe the external world isn't always something
              you need to conquer. Maybe sometimes it is
              something you need to understand."
            </p>
          </div>
        </div>
      </section>

      {/* WHAT YOU RECEIVE */}
      <section className="bg-[#071b33] px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-5xl">

          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[.3em] text-amber-300">
              Your complimentary reading experience
            </p>

            <h2 className="mt-5 font-serif text-3xl font-semibold sm:text-5xl">
              Begin the Journey
            </h2>

            <p className="mx-auto mt-5 max-w-2xl leading-8 text-slate-300">
              Receive the complete introduction and opening chapter
              of Understanding External Reflections.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2">

            <article className="rounded-2xl border border-white/10 bg-[#102a43] p-8">
              <BookOpen className="h-9 w-9 text-amber-300" />

              <p className="mt-5 text-xs font-bold uppercase tracking-widest text-amber-300">
                First
              </p>

              <h3 className="mt-3 font-serif text-2xl font-semibold">
                Introduction
              </h3>

              <p className="mt-4 leading-7 text-slate-300">
                Before You Begin
              </p>

              <p className="mt-3 text-sm leading-7 text-slate-400">
                Discover how an unexpected conversation became
                an exploration of the relationship between our
                inner world and external experiences.
              </p>
            </article>

            <article className="rounded-2xl border border-white/10 bg-[#102a43] p-8">
              <Sparkles className="h-9 w-9 text-amber-300" />

              <p className="mt-5 text-xs font-bold uppercase tracking-widest text-amber-300">
                Then
              </p>

              <h3 className="mt-3 font-serif text-2xl font-semibold">
                Chapter One — The Mirror
              </h3>

              <p className="mt-4 leading-7 text-slate-300">
                What happens when your internal experience
                changes, but your external circumstances
                haven't caught up?
              </p>

              <p className="mt-3 text-sm leading-7 text-slate-400">
                Explore the opening dialogue and discover a
                different way of looking at the reflection.
              </p>
            </article>

          </div>
        </div>
      </section>

      {/* AUTHOR */}
      <section className="border-y border-white/10 bg-[#0b223b] px-5 py-20 sm:px-8">
        <div className="mx-auto grid max-w-5xl items-center gap-10 md:grid-cols-[220px_1fr]">

          <Image
            src="/gary-walker-author.png"
            alt="Gary Walker, author"
            width={1022}
            height={1200}
            className="mx-auto h-auto w-full max-w-[220px] rounded-2xl border border-amber-300/30 object-contain"
          />

          <div>
            <p className="text-xs font-bold uppercase tracking-[.3em] text-amber-300">
              A note from the author
            </p>

            <h2 className="mt-4 font-serif text-4xl font-semibold">
              Gary Walker
            </h2>

            <p className="mt-5 leading-8 text-slate-300">
              I didn't set out to write a book. There was simply
              a conversation that began with questions I had
              been asking myself for a long time.
            </p>

            <p className="mt-4 leading-8 text-slate-300">
              What followed was an exploration that challenged
              familiar ways of thinking and introduced a different
              perspective on how we understand and experience life.
            </p>

            <p className="mt-4 leading-8 text-slate-300">
              My hope is that something within these pages
              inspires you to ask a question you might not
              otherwise have considered.
            </p>

            <p className="mt-6 font-serif text-xl font-semibold text-amber-200">
              Love. Investigate. Venture. Enjoy.
            </p>
          </div>
        </div>
      </section>

      {/* REGISTRATION */}
      <section
        id="get-free-chapter"
        className="scroll-mt-8 relative overflow-hidden border-y border-amber-200/20 bg-[radial-gradient(ellipse_at_50%_0%,rgba(242,178,74,.18),transparent_55%),linear-gradient(145deg,#102a43,#071b33)] px-5 py-20 sm:px-8 sm:py-28"
      >
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[.85fr_1.15fr]">

          <div className="mx-auto w-full max-w-[340px]">
            <Image
              src="/understanding-external-reflections-mockup.png"
              alt="Understanding External Reflections"
              width={600}
              height={800}
              className="h-auto w-full object-contain drop-shadow-2xl"
            />
          </div>

          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/30 bg-emerald-300/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-emerald-200">
              <Download className="h-4 w-4" />
              Your complimentary reading experience
            </div>

            <h2 className="mt-6 font-serif text-4xl font-semibold leading-tight sm:text-5xl">
              Your Journey Begins Here.
            </h2>

            <p className="mt-6 text-lg leading-8 text-slate-300">
              Receive the complete introduction and Chapter One
              of Understanding External Reflections.
            </p>

            <div className="mt-8 rounded-2xl border border-amber-200/20 bg-[#071b33]/80 p-6 sm:p-8">

              <p className="text-3xl font-bold text-emerald-300">
                FREE
              </p>

              <h3 className="mt-2 font-serif text-2xl font-semibold">
                Get Your Free Chapter
              </h3>

              <p className="mt-3 text-sm leading-7 text-slate-300">
                Enter your details below. We'll email your
                complimentary reading experience.
              </p>

              <form
                action="/api/free-chapter-signup"
                method="POST"
                className="mt-7 space-y-5"
              >
                <div>
                  <label
                    htmlFor="reader-name"
                    className="mb-2 block text-sm font-semibold text-slate-200"
                  >
                    First name
                  </label>

                  <input
                    id="reader-name"
                    name="name"
                    type="text"
                    autoComplete="given-name"
                    required
                    maxLength={100}
                    placeholder="Your first name"
                    className="w-full rounded-xl border border-white/15 bg-white/[.06] px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-amber-300"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reader-email"
                    className="mb-2 block text-sm font-semibold text-slate-200"
                  >
                    Email address
                  </label>

                  <input
                    id="reader-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-white/15 bg-white/[.06] px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-amber-300"
                  />
                </div>

                <label className="flex items-start gap-3 text-xs leading-6 text-slate-300">
                  <input
                    type="checkbox"
                    name="marketingConsent"
                    value="yes"
                    className="mt-1 h-4 w-4 shrink-0 accent-amber-300"
                  />

                  <span>
                    I'd also like to receive occasional reflections,
                    book announcements, and special offers from
                    Awakened Perspective Press. I can unsubscribe
                    at any time.
                  </span>
                </label>

                {/* Honeypot spam protection */}
                <div
                  className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden"
                  aria-hidden="true"
                >
                  <label htmlFor="website">Leave blank</label>
                  <input
                    id="website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-amber-300 px-6 py-4 font-bold text-[#071b33] transition hover:bg-amber-200"
                >
                  Send Me My Free Chapter
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <p className="mt-4 text-center text-xs leading-6 text-slate-400">
                No purchase necessary. Your free reading experience
                will be delivered by email. Your information will
                be handled in accordance with our privacy policy.
              </p>

              <p className="mt-3 text-center text-xs">
                <Link
                  href="/privacy-policy"
                  className="text-amber-200 underline hover:text-amber-100"
                >
                  Privacy Policy
                </Link>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FINAL INVITATION */}
      <section className="bg-[#071b33] px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-4xl text-center">

          <h2 className="font-serif text-3xl font-semibold leading-tight sm:text-5xl">
            What If the Answers You've Been Searching For
            Begin With a Different Question?
          </h2>

          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-300">
            Sometimes all it takes is a different perspective
            to open the door to an entirely different experience.
          </p>

          <a
            href="#get-free-chapter"
            className="mt-9 inline-flex items-center justify-center gap-2 rounded-full bg-amber-300 px-8 py-4 font-bold text-[#071b33] transition hover:bg-amber-200"
          >
            Begin Reading Free
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/10 px-5 py-8 text-center text-sm text-slate-400">
        <p>
          © {new Date().getFullYear()} Awakened Perspective Press.
          All rights reserved.
        </p>

        <p className="mt-2">
          Understanding External Reflections by Gary Walker
        </p>

        <div className="mt-3 flex justify-center gap-5">
          <Link href="/" className="hover:text-amber-200">
            Home
          </Link>
          <Link href="/contact" className="hover:text-amber-200">
            Contact
          </Link>
          <Link href="/privacy-policy" className="hover:text-amber-200">
            Privacy
          </Link>
        </div>
      </footer>
    </main>
  );
}