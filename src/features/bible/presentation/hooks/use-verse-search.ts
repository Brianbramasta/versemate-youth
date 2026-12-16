"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { sanitizeBibleText } from "@/src/shared/lib/bible-reference";
import {
  getDailyPromptSeed,
  getPersonalizedPrompts,
} from "@/src/shared/lib/prompt-pool";
import {
  VERSE_SEARCH_BUSY_MESSAGE,
  VERSE_SEARCH_RETRY_DELAY_SECONDS,
} from "@/src/features/bible/domain/search-error";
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
  const [retryUntil, setRetryUntil] = useState<number | null>(null);
  const [retrySecondsLeft, setRetrySecondsLeft] = useState(0);
  const searchMutation = useMutation({
    mutationFn: (searchText: string) =>
      searchVersesClientUseCase.execute(searchText),
    onError: (error) => {
      if (error.message === VERSE_SEARCH_BUSY_MESSAGE) {
        setRetrySecondsLeft(VERSE_SEARCH_RETRY_DELAY_SECONDS);
        setRetryUntil(
          Date.now() + VERSE_SEARCH_RETRY_DELAY_SECONDS * 1000,
        );
      } else {
        setRetrySecondsLeft(0);
        setRetryUntil(null);
      }
    },
    onSuccess: (result, searchText) => {
      setRetrySecondsLeft(0);
      setRetryUntil(null);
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

  useEffect(() => {
    if (retryUntil === null) return;

    const updateRemaining = () => {
      const remaining = Math.max(
        0,
        Math.ceil((retryUntil - Date.now()) / 1000),
      );
      setRetrySecondsLeft(remaining);
      if (remaining === 0) window.clearInterval(interval);
    };
    const interval = window.setInterval(updateRemaining, 1000);
    updateRemaining();

    return () => window.clearInterval(interval);
  }, [retryUntil]);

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
    if (!trimmedQuery || searchMutation.isPending || retrySecondsLeft > 0) return;

    setVerses([]);
    searchMutation.reset();
    setRetryUntil(null);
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
  };
}
