"use client";

import { AppHeader } from "@/components/app-header";
import { SearchForm } from "@/components/search-form";
import { LoadingVerses, SearchError } from "@/components/search-status";
import { VerseResults } from "@/components/verse-results";
import { useVerseSearch } from "@/hooks/use-verse-search";

export default function Home() {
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
        <SearchError
          error={error}
          onRetry={() => void searchVerses()}
        />
      )}
      {!loading && verses.length > 0 && (
        <VerseResults
          verses={verses}
          copiedIndex={copiedIndex}
          copyErrorIndex={copyErrorIndex}
          onCopy={(verse, index) => void copyVerse(verse, index)}
        />
      )}

      <footer className="mt-12 text-center text-xs text-stone-500">
        <p>VerseMate Youth · Dibuat dengan hangat untuk anak muda.</p>
      </footer>
    </main>
  );
}
