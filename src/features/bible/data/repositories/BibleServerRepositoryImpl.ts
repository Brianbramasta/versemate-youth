import type { BibleRepository } from "@/src/features/bible/domain/repositories/BibleRepository.interface";
import type { VerseSearchResult } from "@/src/features/bible/domain/entities/Bible";
import {
  readBibleChapter,
  readBibleVerseRange,
} from "@/src/features/bible/data/sources/bible-data";

export class BibleServerRepositoryImpl implements BibleRepository {
  async searchVerses(): Promise<VerseSearchResult> {
    throw new Error("Pencarian Gemini diproses oleh source server.");
  }

  getChapter(bookSlug: string, chapter: number) {
    return readBibleChapter(bookSlug, chapter);
  }

  getVerseRange(
    bookSlug: string,
    chapter: number,
    firstVerse: number,
    lastVerse: number,
  ) {
    return readBibleVerseRange(bookSlug, chapter, firstVerse, lastVerse);
  }
}
