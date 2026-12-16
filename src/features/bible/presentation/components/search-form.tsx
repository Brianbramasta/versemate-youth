"use client";

import type { FormEvent } from "react";
import type { PromptItem } from "@/src/shared/lib/prompt-pool";

type SearchFormProps = {
  query: string;
  loading: boolean;
  retrySecondsLeft: number;
  quickPrompts: PromptItem[];
  onQueryChange: (query: string) => void;
  onSubmit: (event?: FormEvent<HTMLFormElement>) => void;
  onRefreshPrompts: () => void;
};

export function SearchForm({
  query,
  loading,
  retrySecondsLeft,
  quickPrompts,
  onQueryChange,
  onSubmit,
  onRefreshPrompts,
}: SearchFormProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-stone-200/70 bg-white p-5 shadow-sm sm:p-6"
    >
      <label htmlFor="query" className="mb-2 block text-sm font-semibold text-stone-700">
        Apa yang sedang kamu rasakan hari ini?
      </label>
      <textarea
        id="query"
        maxLength={250}
        rows={4}
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="Contoh: Lagi overthinking soal masa depan, ngerasa tertinggal dari teman-teman..."
        className="w-full resize-none rounded-xl border border-stone-300 bg-stone-50/50 px-4 py-3 text-base text-stone-800 placeholder:text-stone-400 transition focus:border-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-700/40"
      />
      <div className="mt-2 flex justify-end">
        <span aria-live="polite" className="text-xs text-stone-500">
          {query.length} / 250
        </span>
      </div>

      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-medium text-stone-500">Atau coba salah satu:</p>
          <button
            type="button"
            aria-label="Acak saran topik"
            title="Acak saran"
            onClick={onRefreshPrompts}
            className="flex h-7 w-7 items-center justify-center rounded-full text-stone-500 transition hover:bg-stone-100 hover:text-amber-900"
          >
            <span aria-hidden="true" className="text-base">↻</span>
          </button>
        </div>
        <div
          key={quickPrompts.map((item) => item.label).join("|")}
          className="fade-up flex min-h-8 flex-wrap items-start gap-2"
        >
          {quickPrompts.map(({ label, prompt }) => (
            <button
              key={label}
              type="button"
              onClick={() => onQueryChange(prompt)}
              className="rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-sm text-amber-900 transition hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <button
        type="submit"
        disabled={!query.trim() || loading || retrySecondsLeft > 0}
        className="mt-5 w-full rounded-xl bg-amber-800 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-amber-900 active:bg-amber-950 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading
          ? "Mencari..."
          : retrySecondsLeft > 0
            ? `Coba lagi dalam ${retrySecondsLeft} detik`
            : "Cari Ayat untukku"}
      </button>
    </form>
  );
}
