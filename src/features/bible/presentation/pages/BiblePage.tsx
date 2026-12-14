"use client";

import { useState } from "react";

import { AppHeader } from "@/src/features/bible/presentation/components/app-header";
import { ChapterModal, type ChapterTarget } from "@/src/features/bible/presentation/components/chapter-modal";
import { SearchForm } from "@/src/features/bible/presentation/components/search-form";
import { LoadingVerses, SearchError } from "@/src/features/bible/presentation/components/search-status";
import { VerseResults } from "@/src/features/bible/presentation/components/verse-results";
import { VerseStoryTemplate } from "@/src/features/bible/presentation/components/VerseStoryTemplate";
import { useVerseSearch } from "@/src/features/bible/presentation/hooks/use-verse-search";
import { useShareVerseImage } from "@/src/features/bible/presentation/hooks/useShareVerseImage";

export function BiblePage() {
  const [selectedChapter, setSelectedChapter] = useState<ChapterTarget | null>(null);
  const {
    activeVerse,
    templateRef,
    isGenerating,
    shareError,
    previewVerse,
    closePreview,
    shareOrDownloadVerse,
  } = useShareVerseImage();
  const {
    query,
    setQuery,
    verses,
    loading,
    error,
    copiedIndex,
    copyErrorIndex,
    searchHistory,
    quickPrompts,
    historyOpen,
    setHistoryOpen,
    refreshPrompts,
    searchVerses,
    copyVerse,
    selectHistoryItem,
  } = useVerseSearch();

  return (
    <main className="mx-auto min-h-screen w-full max-w-2xl px-5 py-8 sm:py-12">
      <AppHeader
        historyOpen={historyOpen}
        searchHistory={searchHistory}
        onToggleHistory={() => setHistoryOpen((open) => !open)}
        onSelectHistory={selectHistoryItem}
      />
      <SearchForm
        query={query}
        loading={loading}
        quickPrompts={quickPrompts}
        onQueryChange={setQuery}
        onSubmit={searchVerses}
        onRefreshPrompts={refreshPrompts}
      />
      {loading && <LoadingVerses />}
      {error && !loading && (
        <SearchError error={error} onRetry={() => void searchVerses()} />
      )}
      {!loading && verses.length > 0 && (
        <VerseResults
          verses={verses}
          copiedIndex={copiedIndex}
          copyErrorIndex={copyErrorIndex}
          onCopy={(verse, index) => void copyVerse(verse, index)}
          onReadChapter={setSelectedChapter}
          onPreview={previewVerse}
        />
      )}
      <VerseStoryTemplate verse={activeVerse} templateRef={templateRef} />
      {activeVerse && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau gambar ${activeVerse.reference}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/70 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closePreview();
          }}
        >
          <div className="flex max-h-[94vh] w-full max-w-sm flex-col items-center gap-3 rounded-2xl bg-white p-4 shadow-2xl">
            <div
              className="flex aspect-[9/16] w-full max-w-[360px] flex-col justify-between overflow-hidden rounded-xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 px-[8%] py-[13%] text-white"
            >
              <div className="flex items-center gap-2 opacity-80">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-200">
                  VerseMate Youth
                </span>
              </div>
              <div className="my-auto space-y-4">
                <p className={`font-serif leading-[1.5] text-slate-50 ${activeVerse.text.length > 260 ? "text-[14px]" : "text-[17px]"}`}>
                  &ldquo;{activeVerse.text}&rdquo;
                </p>
                <div className="flex items-center justify-between border-t border-white/15 pt-3">
                  <span className="text-[15px] font-bold text-amber-300">{activeVerse.reference}</span>
                  <span className="rounded-full bg-white/10 px-2 py-1 text-[10px] text-slate-200">TB</span>
                </div>
                <p className="text-[12px] italic leading-[1.5] text-slate-300">
                  {activeVerse.practical_illustration}
                </p>
              </div>
              <div className="flex items-center justify-between text-[9px] text-slate-400 opacity-75">
                <span>Temukan ayat sesuai pergumulanmu</span>
                <span>versemate.app</span>
              </div>
            </div>
            {shareError && (
              <p role="alert" className="text-center text-sm text-red-700">
                {shareError}
              </p>
            )}
            <div className="flex w-full gap-2">
              <button
                type="button"
                onClick={closePreview}
                disabled={isGenerating}
                className="flex-1 rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 disabled:opacity-60"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => void shareOrDownloadVerse(activeVerse)}
                disabled={isGenerating}
                className="flex-1 rounded-lg bg-amber-900 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isGenerating ? "Menyiapkan..." : "Bagikan"}
              </button>
            </div>
          </div>
        </div>
      )}
      {selectedChapter && (
        <ChapterModal
          key={`${selectedChapter.bookSlug}-${selectedChapter.chapter}-${selectedChapter.highlightVerses.join("-")}`}
          target={selectedChapter}
          onClose={() => setSelectedChapter(null)}
        />
      )}
      <footer className="mt-12 text-center text-xs text-stone-500">
        <p>VerseMate Youth · Dibuat dengan hangat untuk anak muda.</p>
      </footer>
    </main>
  );
}
