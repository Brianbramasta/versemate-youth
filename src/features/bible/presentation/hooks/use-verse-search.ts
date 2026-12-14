"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import {
  getDailyPromptSeed,
  getPersonalizedPrompts,
  MAX_SEARCH_HISTORY,
  SEARCH_HISTORY_KEY,
} from "@/src/shared/lib/prompt-pool";
import type { SearchHistoryItem, Verse } from "@/src/shared/lib/verse-types";
import { parseBibleReference } from "@/src/shared/lib/bible-reference";
import { BibleClientContainer } from "@/src/features/bible/di/BibleClientContainer";

function normalizeVerse(value: unknown): Verse | null {
  if (
    !value ||
    typeof value !== "object" ||
    !("reference" in value) ||
    typeof value.reference !== "string" ||
    !("text" in value) ||
    typeof value.text !== "string" ||
    !("context_summary" in value) ||
    typeof value.context_summary !== "string" ||
    !("practical_illustration" in value) ||
    typeof value.practical_illustration !== "string"
  ) {
    return null;
  }

  const parsed = parseBibleReference(value.reference);
  if (!parsed) return null;

  return {
    reference: value.reference,
    bookSlug: parsed.bookSlug,
    chapter: parsed.chapter,
    highlightVerses: parsed.highlightVerses,
    text: value.text,
    context_summary: value.context_summary,
    practical_illustration: value.practical_illustration,
  };
}

export function useVerseSearch() {
  const [query, setQuery] = useState("");
  const [verses, setVerses] = useState<Verse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copyErrorIndex, setCopyErrorIndex] = useState<number | null>(null);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const stored = JSON.parse(localStorage.getItem(SEARCH_HISTORY_KEY) ?? "[]");
      if (!Array.isArray(stored)) return [];
      return stored
        .slice(0, MAX_SEARCH_HISTORY)
        .flatMap((item): SearchHistoryItem[] => {
          if (typeof item === "string") return [{ query: item, verses: [] }];
          if (
            item &&
            typeof item === "object" &&
            "query" in item &&
            typeof item.query === "string" &&
            "verses" in item &&
            Array.isArray(item.verses)
          ) {
            return [{
              query: item.query,
              verses: item.verses
                .map((verse: unknown): Verse | null => normalizeVerse(verse))
                .filter((verse: Verse | null): verse is Verse => verse !== null),
            }];
          }
          return [];
        });
    } catch {
      return [];
    }
  });
  const [historyOpen, setHistoryOpen] = useState(false);
  const [promptSeed, setPromptSeed] = useState(0);
  const requestInProgress = useRef(false);
  const searchMutation = useMutation({
    mutationFn: async (searchText: string) => {
      const response = await BibleClientContainer.searchVerses(searchText);
      return response.data;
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

  function saveSearchHistory(searchText: string, searchVerses: Verse[]) {
    const normalized = searchText.trim();
    if (!normalized) return;

    setSearchHistory((current) => {
      const next = [
        { query: normalized, verses: searchVerses },
        ...current.filter((item) => item.query !== normalized),
      ].slice(
        0,
        MAX_SEARCH_HISTORY,
      );
      localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next));
      return next;
    });
  }

  async function searchVerses(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const trimmedQuery = query.trim();
    if (!trimmedQuery || requestInProgress.current) return;

    requestInProgress.current = true;
    setLoading(true);
    setError("");
    setVerses([]);

    try {
      const data = await searchMutation.mutateAsync(trimmedQuery);

      if (!Array.isArray(data.verses) || data.verses.length !== 3) {
        throw new Error("Jawaban belum lengkap. Coba cari sekali lagi ya.");
      }

      const normalizedVerses = data.verses
        .map(normalizeVerse)
        .filter((verse): verse is Verse => verse !== null);
      if (normalizedVerses.length !== 3) {
        throw new Error("Jawaban belum lengkap. Coba cari sekali lagi ya.");
      }

      setVerses(normalizedVerses);
      saveSearchHistory(trimmedQuery, normalizedVerses);
    } catch (requestError) {
      setError(
        axios.isAxiosError<{ error?: string }>(requestError)
          ? requestError.response?.data?.error ||
            "Ada kendala saat mencari ayat. Coba lagi ya."
          : requestError instanceof Error
          ? requestError.message
          : "Koneksi sedang bermasalah. Coba lagi beberapa saat ya.",
      );
    } finally {
      requestInProgress.current = false;
      setLoading(false);
    }
  }

  async function copyVerse(verse: Verse, index: number) {
    const text = `${verse.reference}\n"${verse.text}"\n\nKonteks: ${verse.context_summary}\n\nIlustrasi: ${verse.practical_illustration}`;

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
    setError("");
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
  };
}
