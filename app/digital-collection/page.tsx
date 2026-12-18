import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import DigitalPurchaseButton from "./DigitalPurchaseButton";

export const metadata: Metadata = {
  title: "Conversations With My Inner Being | Digital Book Collection",
  description:
    "Explore perspective, abundance, and joy through the three-book Conversations With My Inner Being digital collection.",
  alternates: {
    canonical: "https://awakenedperspectivepress.com/digital-collection",
  },
};

const books = [
  {
    title: "Understanding External Reflections",
    theme: "PERSPECTIVE",
    description:
      "Explore the relationship between your inner world and the experiences reflected in your external reality.",
    product: "understanding-external-reflections-ebook",
  },
  {
    title: "Abundance Abounds",
    theme: "ABUNDANCE",
    description:
      "Discover a different relationship with abundance through being, alignment, expression, and experience.",
    product: "abundance-abounds-ebook",
  },
  {
    title: "Finding Greatest Joy",
    theme: "JOY",
    description:
      "Explore the internal shift that opens the way to discovering direction and experiencing greater joy.",
    product: "finding-greatest-joy-ebook",
  },
];

export default function DigitalCollectionPage() {
  return (
    <main className="min-h-screen bg-[#071b33] px-5 py-14 text-white sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="text-center">
          <Link
            href="/"
            className="text-sm font-semibold tracking-wide text-amber-200"
          >
            AWAKENED PERSPECTIVE PRESS
          </Link>

          <p className="mt-12 text-xs font-bold uppercase tracking-[.35em] text-amber-300">
            Three books. One continuing conversation.
          </p>

          <h1 className="mx-auto mt-5 max-w-4xl font-serif text-4xl font-semibold leading-tight sm:text-6xl">
            Conversations With My Inner Being
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-300">
            A journey through perspective, abundance, and joy. Explore
            the collection individually or experience all three books
            together.
          </p>
        </header>

        <div className="mx-auto mt-12 max-w-3xl">
          <Image
            src="/conversations-with-my-inner-being-hero.png"
            alt="Conversations With My Inner Being three-book collection"
            width={1200}
            height={800}
            priority
            className="h-auto w-full rounded-2xl"
          />
        </div>

        <section className="mt-14 rounded-3xl border border-amber-300/50 bg-white/5 p-7 text-center sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[.3em] text-amber-300">
            Complete digital collection
          </p>

          <h2 className="mt-4 font-serif text-3xl font-semibold sm:text-4xl">
            All Three eBooks
          </h2>

          <p className="mt-4 text-slate-300">
            Receive all three books as downloadable PDF eBooks.
          </p>

          <div className="mt-6 flex items-center justify-center gap-4">
            <span className="text-lg text-slate-400 line-through">$23.97</span>
            <span className="font-serif text-5xl font-bold text-amber-300">
              $14.99
            </span>
          </div>

          <p className="mt-2 text-sm text-amber-200">
            Save $8.98 — more than 37% off the individual prices.
          </p>

          <div className="mx-auto mt-8 max-w-md">
            <DigitalPurchaseButton
              product="complete-digital-collection"
              featured
            >
              Get the Complete Collection — $14.99
            </DigitalPurchaseButton>
          </div>

          <p className="mt-4 text-xs text-slate-400">
            One-time payment. Digital PDF downloads. No physical books or
            shipping included.
          </p>
        </section>

        <section className="mt-16">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[.3em] text-amber-300">
              Explore each book
            </p>
            <h2 className="mt-4 font-serif text-3xl font-semibold">
              Choose Your Conversation
            </h2>
          </div>

          <div className="mt-9 grid gap-6 md:grid-cols-3">
            {books.map((book) => (
              <article
                key={book.product}
                className="flex flex-col rounded-2xl border border-white/10 bg-white/5 p-6"
              >
                <p className="text-xs font-bold tracking-[.25em] text-amber-300">
                  {book.theme}
                </p>

                <h3 className="mt-4 font-serif text-2xl font-semibold">
                  {book.title}
                </h3>

                <p className="mt-4 flex-1 text-sm leading-7 text-slate-300">
                  {book.description}
                </p>

                <p className="mt-6 font-serif text-3xl font-semibold">
                  $7.99
                </p>

                <div className="mt-5">
                  <DigitalPurchaseButton product={book.product}>
                    Get This eBook
                  </DigitalPurchaseButton>
                </div>
              </article>
            ))}
          </div>
        </section>

        <footer className="mt-16 border-t border-white/10 pt-8 text-center">
          <p className="text-sm text-slate-400">
            Love. Investigate. Venture. Enjoy.
          </p>
          <Link
            href="/"
            className="mt-4 inline-block text-sm text-amber-200 underline"
          >
            Return to Awakened Perspective Press
          </Link>
        </footer>
      </div>
    </main>
  );
}