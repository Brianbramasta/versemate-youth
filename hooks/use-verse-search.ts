"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import {
  getPersonalizedPrompts,
  MAX_SEARCH_HISTORY,
  PromptItem,
  PROMPT_POOL,
  SEARCH_HISTORY_KEY,
} from "@/lib/prompt-pool";
import type { SearchHistoryItem, Verse } from "@/lib/verse-types";

export function useVerseSearch() {
  const [query, setQuery] = useState("");
  const [verses, setVerses] = useState<Verse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copyErrorIndex, setCopyErrorIndex] = useState<number | null>(null);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>([]);
  const [quickPrompts, setQuickPrompts] = useState<PromptItem[]>(PROMPT_POOL.slice(0, 4));
  const [historyOpen, setHistoryOpen] = useState(false);
  const [promptSeed, setPromptSeed] = useState(0);
  const requestInProgress = useRef(false);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(SEARCH_HISTORY_KEY) ?? "[]");
      const history = Array.isArray(stored)
        ? stored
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
                return [{ query: item.query, verses: item.verses as Verse[] }];
              }
              return [];
            })
        : [];
      setSearchHistory(history);
      setQuickPrompts(getPersonalizedPrompts(history.map((item) => item.query)));
    } catch {
      setSearchHistory([]);
      setQuickPrompts(getPersonalizedPrompts([]));
    }
  }, []);

  useEffect(() => {
    setQuickPrompts(
      getPersonalizedPrompts(searchHistory.map((item) => item.query), promptSeed),
    );
  }, [promptSeed, searchHistory]);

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
      const response = await fetch("/api/search-verse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmedQuery }),
      });
      const data: { verses?: Verse[]; error?: string } = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Ada kendala saat mencari ayat. Coba lagi ya.");
      }

      if (!Array.isArray(data.verses) || data.verses.length !== 3) {
        throw new Error("Jawaban belum lengkap. Coba cari sekali lagi ya.");
      }

      setVerses(data.verses);
      saveSearchHistory(trimmedQuery, data.verses);
    } catch (requestError) {
      setError(
        requestError instanceof Error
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
    setQuickPrompts(
      getPersonalizedPrompts(
        searchHistory.map((item) => item.query),
        nextSeed,
        quickPrompts.map((item) => item.prompt),
      ),
    );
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
