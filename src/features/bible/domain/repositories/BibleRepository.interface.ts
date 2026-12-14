import type {
  Chapter,
  VerseSearchResult,
} from "@/src/features/bible/domain/entities/Bible";

export interface BibleRepository {
  searchVerses(query: string): Promise<VerseSearchResult>;
  getChapter(bookSlug: string, chapter: number): Promise<Chapter | null>;
}
