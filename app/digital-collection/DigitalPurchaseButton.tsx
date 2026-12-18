"use client";

import { useState } from "react";

type Props = {
  product: string;
  children: React.ReactNode;
  featured?: boolean;
};

export default function DigitalPurchaseButton({
  product,
  children,
  featured = false,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handlePurchase() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/digital-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product }),
      });

      const data = await response.json();

      if (!response.ok || !data.url) {
        throw new Error(data.error || "Unable to start checkout.");
      }

      window.location.assign(data.url);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handlePurchase}
        disabled={loading}
        className={
          featured
            ? "inline-flex w-full items-center justify-center rounded-full bg-amber-300 px-7 py-4 font-bold text-[#071b33] transition hover:bg-amber-200 disabled:cursor-wait disabled:opacity-60"
            : "inline-flex items-center justify-center rounded-full border border-amber-300 px-6 py-3 font-semibold text-amber-200 transition hover:bg-amber-300 hover:text-[#071b33] disabled:cursor-wait disabled:opacity-60"
        }
      >
        {loading ? "Preparing secure checkout..." : children}
      </button>

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}