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
import { sanitizeBibleText } from "@/src/shared/lib/bible-reference";

export function BiblePage() {
  const [selectedChapter, setSelectedChapter] = useState<ChapterTarget | null>(null);
  const {
    activeVerse,
    storyTheme,
    setStoryTheme,
    showReflection,
    setShowReflection,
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
    retrySecondsLeft,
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
  const cleanActiveVerseText = activeVerse
    ? sanitizeBibleText(activeVerse.text)
    : "";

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
        retrySecondsLeft={retrySecondsLeft}
        quickPrompts={quickPrompts}
        onQueryChange={setQuery}
        onSubmit={searchVerses}
        onRefreshPrompts={refreshPrompts}
      />
      {loading && <LoadingVerses />}
      {error && !loading && (
        <SearchError
          error={error}
          retrySecondsLeft={retrySecondsLeft}
          onRetry={() => void searchVerses()}
        />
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
      <VerseStoryTemplate
        verse={activeVerse}
        templateRef={templateRef}
        theme={storyTheme}
        showReflection={showReflection}
      />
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
              className={`flex aspect-[9/16] w-full max-w-[360px] flex-col justify-between overflow-hidden rounded-xl px-[8%] pt-[13%] pb-[10%] ${
                storyTheme === "cream"
                  ? "bg-[#FAF7F2] text-[#292524]"
                  : "bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 text-white"
              }`}
            >
              <div className="flex items-center gap-2 opacity-80">
                <span className={`h-2 w-2 rounded-full ${storyTheme === "cream" ? "bg-amber-700" : "bg-amber-400"}`} />
                <span className={`text-[11px] font-semibold uppercase tracking-[0.2em] ${storyTheme === "cream" ? "text-amber-800" : "text-amber-200"}`}>
                  VerseMate Youth
                </span>
              </div>
              <div className="my-auto space-y-4">
                <p className={`font-serif leading-[1.5] ${storyTheme === "cream" ? "text-[#292524]" : "text-slate-50"} ${cleanActiveVerseText.length > 260 ? "text-[14px]" : "text-[17px]"}`}>
                  &ldquo;{cleanActiveVerseText}&rdquo;
                </p>
                <div className={`flex items-center justify-between border-t pt-3 ${storyTheme === "cream" ? "border-stone-300" : "border-white/15"}`}>
                  <span className={`text-[15px] font-bold ${storyTheme === "cream" ? "text-amber-800" : "text-amber-300"}`}>{activeVerse.reference}</span>
                  <span className={`rounded-full px-2 py-1 text-[10px] ${storyTheme === "cream" ? "bg-stone-200 text-stone-700" : "bg-white/10 text-slate-200"}`}>TB</span>
                </div>
                {showReflection && activeVerse.practical_illustration && (
                  <p className={`pt-1 text-[12px] italic leading-[1.5] ${storyTheme === "cream" ? "text-stone-600" : "text-slate-300"}`}>
                    {activeVerse.practical_illustration}
                  </p>
                )}
              </div>
              <div className={`flex items-center justify-between text-[9px] opacity-75 ${storyTheme === "cream" ? "text-stone-500" : "text-slate-400"}`}>
                <span>Temukan ayat sesuai pergumulanmu</span>
                <span>versemate.rakitlab.web.id</span>
              </div>
            </div>
            {shareError && (
              <p role="alert" className="text-center text-sm text-red-700">
                {shareError}
              </p>
            )}
            <div className="flex w-full items-center justify-between rounded-xl border border-stone-200 px-3 py-2.5">
              <span className="text-sm font-medium text-stone-700">
                Sertakan refleksi singkat
              </span>
              <button
                type="button"
                role="switch"
                aria-label="Sertakan refleksi singkat"
                aria-checked={showReflection}
                onClick={() => setShowReflection((current) => !current)}
                className={`relative h-7 w-12 rounded-full transition ${
                  showReflection ? "bg-amber-700" : "bg-stone-300"
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition ${
                    showReflection ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </div>
            <div className="grid w-full grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={storyTheme === "dark"}
                onClick={() => setStoryTheme("dark")}
                className={`rounded-lg border px-3 py-2 text-sm font-medium ${
                  storyTheme === "dark"
                    ? "border-slate-800 bg-slate-800 text-white"
                    : "border-stone-300 text-stone-600"
                }`}
              >
                Gelap
              </button>
              <button
                type="button"
                aria-pressed={storyTheme === "cream"}
                onClick={() => setStoryTheme("cream")}
                className={`rounded-lg border px-3 py-2 text-sm font-medium ${
                  storyTheme === "cream"
                    ? "border-amber-800 bg-[#FAF7F2] text-amber-900"
                    : "border-stone-300 text-stone-600"
                }`}
              >
                Warm Cream
              </button>
            </div>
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
