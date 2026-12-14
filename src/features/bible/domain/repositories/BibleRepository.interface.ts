import type { Chapter, Verse } from "@/src/features/bible/domain/entities/Bible";

export interface BibleRepository {
  getChapter(bookSlug: string, chapter: number): Promise<Chapter | null>;
  getVerseRange(
    bookSlug: string,
    chapter: number,
    firstVerse: number,
    lastVerse: number,
  ): Promise<Omit<Verse, "context_summary" | "practical_illustration">>;
}
