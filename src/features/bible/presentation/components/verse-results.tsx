"use client";

import type { Verse } from "@/src/shared/lib/verse-types";
import type { ChapterTarget } from "@/src/features/bible/presentation/components/chapter-modal";
import { sanitizeBibleText } from "@/src/shared/lib/bible-reference";

type VerseResultsProps = {
  verses: Verse[];
  copiedIndex: number | null;
  copyErrorIndex: number | null;
  onCopy: (verse: Verse, index: number) => void;
  onReadChapter: (target: ChapterTarget) => void;
  onPreview: (verse: Verse) => void;
};

export function VerseResults({
  verses,
  copiedIndex,
  copyErrorIndex,
  onCopy,
  onReadChapter,
  onPreview,
}: VerseResultsProps) {
  return (
    <section aria-live="polite" className="mt-8 space-y-4">
      <p className="text-center text-sm text-stone-600">
        Tiga ayat yang mungkin menguatkanmu hari ini:
      </p>
      {verses.map((verse, index) => (
        <article
          key={`${verse.reference}-${index}`}
          className="fade-up rounded-2xl border border-stone-200/70 bg-white p-5 shadow-sm sm:p-6"
          style={{ animationDelay: `${index * 100}ms` }}
        >
          <h2 className="text-lg font-bold text-amber-900">{verse.reference}</h2>
          <p className="verse-text mt-2 text-[17px] italic leading-relaxed text-stone-800">
            &ldquo;{sanitizeBibleText(verse.text)}&rdquo;
          </p>
          <div className="mt-4 space-y-3 border-t border-stone-200 pt-4">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500">Konteks</h3>
              <p className="mt-1 text-[15px] leading-relaxed text-stone-700">{verse.context_summary}</p>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500">Ilustrasi</h3>
              <p className="mt-1 text-[15px] leading-relaxed text-stone-700">{verse.practical_illustration}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() =>
                onReadChapter({
                  bookSlug: verse.bookSlug,
                  chapter: verse.chapter,
                  highlightVerses: verse.highlightVerses,
                })
              }
              className="w-full md:w-fit rounded-lg border border-stone-200 bg-stone-50 px-4 py-1.5 text-sm font-medium text-stone-700 transition hover:border-stone-300 hover:bg-stone-100"
            >
              Baca Pasal {verse.chapter}
            </button>
            <div className="flex flex-wrap  items-center gap-2 w-full md:w-fit">
              <button
                type="button"
                onClick={() => onCopy(verse, index)}
                className={`w-full md:w-fit rounded-lg border border-stone-200 bg-stone-50 px-4 py-1.5 text-sm font-medium transition hover:border-stone-300 hover:bg-stone-100 ${
                  copiedIndex === index ? "text-amber-900" : "text-stone-700"
                }`}
              >
                {copiedIndex === index
                  ? "Tersalin ✓"
                  : copyErrorIndex === index
                    ? "Gagal menyalin"
                    : "Salin"}
              </button>
              <button
                type="button"
                onClick={() => onPreview(verse)}
                className="w-full md:w-fit inline-flex items-center gap-1.5 rounded-lg bg-amber-900 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-amber-800 flex items-center justify-center"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-4 w-4"
                >
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <circle cx="8.5" cy="10" r="1.5" />
                  <path d="M6 17l4.5-4.5 3 3 2-2L19 17" />
                </svg>
                Bagikan Ayat
              </button>
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}
