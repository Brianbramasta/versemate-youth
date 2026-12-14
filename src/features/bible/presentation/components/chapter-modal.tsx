"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import type { ChapterResponse } from "@/src/shared/lib/verse-types";
import { BibleClientContainer } from "@/src/features/bible/di/BibleClientContainer";

export type ChapterTarget = {
  bookSlug: string;
  chapter: number;
  highlightVerses: number[];
};

type ChapterModalProps = {
  target: ChapterTarget;
  onClose: () => void;
};

export function ChapterModal({ target, onClose }: ChapterModalProps) {
  const [chapter, setChapter] = useState<ChapterResponse | null>(null);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [activeChapter, setActiveChapter] = useState(target.chapter);
  const [activeHighlights, setActiveHighlights] = useState(target.highlightVerses);
  const [isLoading, setIsLoading] = useState(true);
  const [isClosing, setIsClosing] = useState(false);
  const verseRefs = useRef(new Map<number, HTMLDivElement>());
  const scrollRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const chapterQuery = useQuery({
    queryKey: ["chapter", target.bookSlug, activeChapter, retryCount],
    queryFn: async ({ signal }) => {
      const response = await BibleClientContainer.getChapter(
        target.bookSlug,
        activeChapter,
        signal,
      );
      return response.data;
    },
  });

  const closeModal = useCallback(() => {
    if (isClosing) return;
    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(() => onClose(), 220);
  }, [isClosing, onClose]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
    };
  }, []);

  useEffect(() => {
    if (chapterQuery.isSuccess) {
      setChapter(chapterQuery.data);
      setError("");
      setIsLoading(false);
    } else if (chapterQuery.isError) {
      const message = axios.isAxiosError<{ error?: string }>(chapterQuery.error)
        ? chapterQuery.error.response?.data?.error || "Pasal belum bisa dimuat."
        : chapterQuery.error instanceof Error
          ? chapterQuery.error.message
          : "Pasal belum bisa dimuat.";
      setError(message);
      setIsLoading(false);
    } else if (chapterQuery.isPending) {
      setIsLoading(true);
    }
  }, [chapterQuery.isSuccess, chapterQuery.isError, chapterQuery.isPending, chapterQuery.data, chapterQuery.error]);

  useEffect(() => {
    if (!chapter) return;
    const frame = window.requestAnimationFrame(() => {
      const firstHighlighted = activeHighlights.find((verse) =>
        verseRefs.current.has(verse),
      );
      if (firstHighlighted) {
        verseRefs.current
          .get(firstHighlighted)
          ?.scrollIntoView({ behavior: "auto", block: "center" });
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [chapter, activeHighlights]);

  function handleNavigateChapter(targetChapter: number) {
    if (
      isLoading ||
      targetChapter < 1 ||
      (chapter && targetChapter > chapter.totalChapters)
    ) {
      return;
    }
    setChapter(null);
    setError("");
    setIsLoading(true);
    setActiveHighlights([]);
    setActiveChapter(targetChapter);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeModal();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [closeModal]);

  return (
    <div
      className={`chapter-modal-backdrop fixed inset-0 z-50 flex overscroll-none items-end justify-center bg-stone-950/35 p-0 sm:items-center sm:p-6 ${
        isClosing ? "chapter-modal-backdrop-closing" : ""
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={`Baca pasal ${target.chapter}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeModal();
      }}
    >
      <section className={`chapter-sheet flex max-h-[88vh] w-full flex-col rounded-t-3xl border border-stone-200 bg-[#faf7f2] shadow-2xl sm:max-h-[82vh] sm:max-w-2xl sm:rounded-3xl ${
        isClosing ? "chapter-sheet-closing" : ""
      }`}>
        <header className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Baca pasal penuh</p>
            <h2 className="text-lg font-bold text-stone-900">
              {chapter ? `${chapter.bookName} ${chapter.chapter}` : `Pasal ${activeChapter}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeModal}
            className="rounded-full px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-200"
          >
            Tutup
          </button>
        </header>

        <div ref={scrollRef} className="overflow-y-auto overscroll-contain px-5 py-5 sm:px-7">
          {!chapter && !error && (
            <div className="space-y-4" aria-label="Memuat pasal">
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="flex gap-3">
                  <div className="skeleton h-5 w-7 rounded" />
                  <div className="skeleton h-14 flex-1 rounded-lg" />
                </div>
              ))}
            </div>
          )}

          {error && (
            <div className="py-10 text-center">
              <p className="text-sm text-red-700">{error}</p>
              <button
                type="button"
                onClick={() => {
                  setChapter(null);
                  setError("");
                  setIsLoading(true);
                  setRetryCount((count) => count + 1);
                }}
                className="mt-4 rounded-lg bg-amber-800 px-4 py-2 text-sm font-medium text-white"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {chapter && (
            <div className="space-y-1">
              {chapter.verses.map((item) => {
                const highlighted = activeHighlights.includes(item.verse);
                return (
                  <div
                    key={item.verse}
                    ref={(element) => {
                      if (element) verseRefs.current.set(item.verse, element);
                      else verseRefs.current.delete(item.verse);
                    }}
                    className={`grid grid-cols-[2.25rem_1fr] gap-2 rounded-xl px-2 py-2 ${
                      highlighted
                        ? "chapter-highlight bg-amber-100/70"
                        : ""
                    }`}
                  >
                    <span className="pt-0.5 text-sm font-bold text-amber-800">{item.verse}</span>
                    <p className="verse-text text-[17px] leading-relaxed text-stone-800">{item.text}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <footer className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-t border-stone-200 px-4 py-3">
          <button
            type="button"
            onClick={() => handleNavigateChapter(activeChapter - 1)}
            disabled={activeChapter <= 1 || isLoading}
            className="justify-self-start rounded-lg px-3 py-2 text-sm font-medium text-amber-900 hover:bg-amber-50 disabled:cursor-not-allowed disabled:text-stone-400 disabled:hover:bg-transparent"
          >
            ← Sebelumnya
          </button>
          <span className="text-sm font-semibold text-stone-600">
            Pasal {activeChapter} / {chapter?.totalChapters ?? "-"}
          </span>
          <button
            type="button"
            onClick={() => handleNavigateChapter(activeChapter + 1)}
            disabled={!chapter || activeChapter >= chapter.totalChapters || isLoading}
            className="justify-self-end rounded-lg px-3 py-2 text-sm font-medium text-amber-900 hover:bg-amber-50 disabled:cursor-not-allowed disabled:text-stone-400 disabled:hover:bg-transparent"
          >
            Selanjutnya →
          </button>
        </footer>
      </section>
    </div>
  );
}
