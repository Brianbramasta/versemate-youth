"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { sanitizeBibleText } from "@/src/shared/lib/bible-reference";
import {
  getDailyPromptSeed,
  getPersonalizedPrompts,
} from "@/src/shared/lib/prompt-pool";
import type { SearchHistoryItem, Verse } from "@/src/shared/lib/verse-types";
import {
  getSearchHistoryUseCase,
  saveSearchHistoryUseCase,
  searchVersesClientUseCase,
} from "@/src/features/bible/di/BibleClientContainer";

export function useVerseSearch() {
  const [query, setQuery] = useState("");
  const [verses, setVerses] = useState<Verse[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copyErrorIndex, setCopyErrorIndex] = useState<number | null>(null);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>(
    () => getSearchHistoryUseCase.execute(),
  );
  const [historyOpen, setHistoryOpen] = useState(false);
  const [promptSeed, setPromptSeed] = useState(0);
  const searchMutation = useMutation({
    mutationFn: (searchText: string) =>
      searchVersesClientUseCase.execute(searchText),
    onSuccess: (result, searchText) => {
      setVerses(result.verses);
      setSearchHistory((current) =>
        saveSearchHistoryUseCase.execute(searchText, result.verses, current),
      );
    },
  });

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setPromptSeed(getDailyPromptSeed());
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const quickPrompts = useMemo(
    () =>
      promptSeed === 0
        ? []
        : getPersonalizedPrompts(
            searchHistory.map((item) => item.query),
            promptSeed,
          ),
    [promptSeed, searchHistory],
  );

  function searchVerses(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const trimmedQuery = query.trim();
    if (!trimmedQuery || searchMutation.isPending) return;

    setVerses([]);
    searchMutation.reset();
    searchMutation.mutate(trimmedQuery);
  }

  async function copyVerse(verse: Verse, index: number) {
    const text = `${verse.reference}\n"${sanitizeBibleText(verse.text)}"\n\nKonteks: ${verse.context_summary}\n\nIlustrasi: ${verse.practical_illustration}`;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setCopyErrorIndex(null);
      window.setTimeout(() => setCopiedIndex(null), 1500);
    } catch {
      setCopyErrorIndex(index);
    }
  }

  function selectHistoryItem(item: SearchHistoryItem) {
    setQuery(item.query);
    setVerses(item.verses);
    searchMutation.reset();
    setHistoryOpen(false);
  }

  function refreshPrompts() {
    const nextSeed = promptSeed * 1009 + (Date.now() % 100000) + 1;
    setPromptSeed(nextSeed);
  }

  return {
    query,
    setQuery,
    verses,
    loading: searchMutation.isPending,
    error: searchMutation.error?.message ?? "",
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
  };
}
