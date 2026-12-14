import type { BibleRepository } from "@/src/features/bible/domain/repositories/BibleRepository.interface";
import {
  readBibleChapter,
  readBibleVerseRange,
} from "@/src/features/bible/data/sources/bible-data";

export class BibleServerRepositoryImpl implements BibleRepository {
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
