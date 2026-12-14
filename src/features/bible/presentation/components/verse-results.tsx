"use client";

import type { Verse } from "@/src/shared/lib/verse-types";
import type { ChapterTarget } from "@/src/features/bible/presentation/components/chapter-modal";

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
            &ldquo;{verse.text}&rdquo;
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
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() =>
                onReadChapter({
                  bookSlug: verse.bookSlug,
                  chapter: verse.chapter,
                  highlightVerses: verse.highlightVerses,
                })
              }
              className="rounded-lg border border-amber-300 px-4 py-1.5 text-sm font-medium text-amber-900 transition hover:bg-amber-50"
            >
              Baca Pasal {verse.chapter}
            </button>
            <button
              type="button"
              onClick={() => onCopy(verse, index)}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${
                copiedIndex === index
                  ? "bg-amber-100 text-amber-900"
                  : "bg-stone-100 text-stone-700 hover:bg-stone-200"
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
              className="rounded-lg bg-amber-900 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-amber-800"
            >
              Pratinjau Gambar
            </button>
          </div>
        </article>
      ))}
    </section>
  );
}
