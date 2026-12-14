"use client";

import { useState } from "react";

import { AppHeader } from "@/src/features/bible/presentation/components/app-header";
import { ChapterModal, type ChapterTarget } from "@/src/features/bible/presentation/components/chapter-modal";
import { SearchForm } from "@/src/features/bible/presentation/components/search-form";
import { LoadingVerses, SearchError } from "@/src/features/bible/presentation/components/search-status";
import { VerseResults } from "@/src/features/bible/presentation/components/verse-results";
import { useVerseSearch } from "@/src/features/bible/presentation/hooks/use-verse-search";

export function BiblePage() {
  const [selectedChapter, setSelectedChapter] = useState<ChapterTarget | null>(null);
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
        />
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
