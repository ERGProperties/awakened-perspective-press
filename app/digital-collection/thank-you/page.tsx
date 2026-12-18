import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Thank You for Your Purchase | Awakened Perspective Press",
  robots: { index: false, follow: false },
};

export default function DigitalCollectionThankYouPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#071b33] px-5 py-16 text-white">
      <div className="w-full max-w-2xl text-center">
        <p className="text-xs font-bold uppercase tracking-[.3em] text-amber-300">
          Awakened Perspective Press
        </p>

        <h1 className="mt-8 font-serif text-4xl font-semibold sm:text-5xl">
          Thank You for Your Purchase.
        </h1>

        <p className="mt-6 text-lg leading-8 text-slate-300">
          Your payment has been received. Your eBook delivery email is
          on its way. Check your inbox for your secure PDF download link
          or links.
        </p>

        <p className="mt-4 text-sm text-slate-400">
          If you don't see the email, check your spam or promotions folder.
        </p>

        <Link
          href="/digital-collection"
          className="mt-10 inline-flex rounded-full bg-amber-300 px-8 py-4 font-bold text-[#071b33] transition hover:bg-amber-200"
        >
          Return to the Digital Collection
        </Link>

        <p className="mt-12 text-sm text-slate-400">
          Love. Investigate. Venture. Enjoy.
        </p>
      </div>
    </main>
  );
}