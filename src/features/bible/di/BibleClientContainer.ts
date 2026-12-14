import { apiClient } from "@/src/infrastructure/api/apiClient";
import type { ChapterResponse, Verse } from "@/src/shared/lib/verse-types";

export const BibleClientContainer = {
  searchVerses(query: string) {
    return apiClient.post<{ verses: Verse[]; error?: string }>(
      "/api/search-verse",
      { query },
    );
  },
  getChapter(bookSlug: string, chapter: number, signal?: AbortSignal) {
    return apiClient.get<ChapterResponse & { error?: string }>(
      "/api/chapter",
      {
        params: { book: bookSlug, chapter },
        signal,
      },
    );
  },
};
