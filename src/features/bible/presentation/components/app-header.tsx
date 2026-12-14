"use client";

import { useEffect } from "react";
import type { SearchHistoryItem } from "@/src/shared/lib/verse-types";

type AppHeaderProps = {
  historyOpen: boolean;
  searchHistory: SearchHistoryItem[];
  onToggleHistory: () => void;
  onSelectHistory: (item: SearchHistoryItem) => void;
};

export function AppHeader({
  historyOpen,
  searchHistory,
  onToggleHistory,
  onSelectHistory,
}: AppHeaderProps) {
  useEffect(() => {
    if (!historyOpen) return;

    function closeOnOutsideClick(event: MouseEvent) {
      const target = event.target;
      if (
        target instanceof Element &&
        target.closest("[data-history-menu]")
      ) {
        return;
      }
      onToggleHistory();
    }

    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [historyOpen, onToggleHistory]);

  return (
    <header className="relative mb-8 text-center">
      <button
        data-history-menu
        type="button"
        aria-label="Riwayat pencarian"
        aria-expanded={historyOpen}
        onClick={onToggleHistory}
        className="absolute right-0 top-0 flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 shadow-sm transition hover:border-amber-300 hover:text-amber-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
          <path d="M3.5 12a8.5 8.5 0 1 0 2.5-6.01L3.5 8.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M3.5 4v4.5H8M12 7.5V12l3 2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {historyOpen && (
        <div
          data-history-menu
          className="absolute right-0 top-11 z-20 w-[min(18rem,calc(100vw-2.5rem))] rounded-xl border border-stone-200 bg-white p-2 text-left shadow-lg"
        >
          <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wide text-stone-500">
            Pencarian terakhir
          </p>
          {searchHistory.length === 0 ? (
            <p className="px-2 py-3 text-sm text-stone-500">Belum ada riwayat pencarian.</p>
          ) : (
            <div className="space-y-1 text-start">
              {searchHistory.map((item) => (
                <button
                  key={item.query}
                  type="button"
                  onClick={() => onSelectHistory(item)}
                  className="w-full rounded-lg px-2 py-2 text-sm leading-snug text-stone-700 transition hover:bg-amber-50 hover:text-amber-950 text-start cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700"
                >
                  {item.query}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-900">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6">
          <path d="M12 3.5v17M6.5 9h11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M5 5.5c2.6-.7 5-.3 7 1.1 2-1.4 4.4-1.8 7-1.1v12c-2.6-.7-5-.3-7 1.1-2-1.4-4.4-1.8-7-1.1v-12Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      </div>
      <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
        VerseMate Youth
      </h1>
      <p className="mt-2 text-base text-stone-600">
        Ceritakan pergumulanmu, temukan ayat yang menguatkan.
      </p>
    </header>
  );
}
