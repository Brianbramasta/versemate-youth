"use client";

import type { Verse } from "@/lib/verse-types";

export function LoadingVerses() {
  return (
    <section aria-label="Sedang mencari ayat" aria-live="polite" className="mt-8 space-y-4">
      {[0, 1, 2].map((item) => (
        <div key={item} className="rounded-2xl border border-stone-200/70 bg-white p-5 sm:p-6">
          <div className="skeleton mb-3 h-5 w-32 rounded" />
          <div className="skeleton mb-2 h-4 w-full rounded" />
          <div className="skeleton mb-4 h-4 w-5/6 rounded" />
          <div className="skeleton mb-2 h-3 w-24 rounded" />
          <div className="skeleton h-3 w-full rounded" />
        </div>
      ))}
      <p className="text-center text-sm italic text-stone-500">
        Mencari ayat yang pas buat kamu...
      </p>
    </section>
  );
}

export function SearchError({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <section aria-live="polite" className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-5 text-center">
      <p className="font-semibold text-red-900">Ups, ada gangguan nih.</p>
      <p className="mt-1 text-sm text-red-700">{error}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-lg bg-red-100 px-5 py-2 text-sm font-medium text-red-900 transition hover:bg-red-200"
      >
        Coba Lagi
      </button>
    </section>
  );
}
