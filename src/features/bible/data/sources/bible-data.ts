import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { BIBLE_BOOKS } from "@/src/shared/lib/bible-books";
import type { ChapterResponse } from "@/src/shared/lib/verse-types";

export type BibleVerse = {
  verse: number;
  text: string;
};

type BibleBookFile = {
  book: string;
  chapters: Record<string, unknown>;
};

export function isBibleBookFile(value: unknown, bookSlug: string): value is BibleBookFile {
  return (
    value !== null &&
    typeof value === "object" &&
    "book" in value &&
    value.book === bookSlug &&
    "chapters" in value &&
    value.chapters !== null &&
    typeof value.chapters === "object" &&
    !Array.isArray(value.chapters)
  );
}

export async function readBibleBook(bookSlug: string): Promise<BibleBookFile> {
  const book = BIBLE_BOOKS[bookSlug];
  if (!book) throw new Error("Unsupported Bible book.");

  const filePath = join(
    process.cwd(),
    "src",
    "features",
    "bible",
    "data",
    "sources",
    book.testament,
    `${bookSlug}.json`,
  );
  const content = await readFile(filePath, "utf8");
  const data: unknown = JSON.parse(content);
  if (!isBibleBookFile(data, bookSlug)) {
    throw new Error(`The local Bible data for ${bookSlug} has an invalid structure.`);
  }
  return data;
}

export async function readBibleChapter(
  bookSlug: string,
  chapter: number,
): Promise<ChapterResponse | null> {
  const data = await readBibleBook(bookSlug);
  const chapterVerses = data.chapters[String(chapter)];
  if (!Array.isArray(chapterVerses)) return null;

  const verses = chapterVerses.flatMap((item): BibleVerse[] => {
    if (
      item &&
      typeof item === "object" &&
      "verse" in item &&
      "text" in item &&
      typeof item.verse === "number" &&
      Number.isInteger(item.verse) &&
      typeof item.text === "string"
    ) {
      return [{ verse: item.verse, text: item.text }];
    }
    return [];
  });
  const book = BIBLE_BOOKS[bookSlug];

  return {
    bookSlug,
    bookName: book.name,
    chapter,
    totalChapters: Object.keys(data.chapters).filter((key) =>
      /^\d+$/.test(key),
    ).length,
    verses,
  };
}

export async function readBibleVerseRange(
  bookSlug: string,
  chapter: number,
  firstVerse: number,
  lastVerse: number,
) {
  const chapterData = await readBibleChapter(bookSlug, chapter);
  if (!chapterData) {
    throw new Error(`Chapter ${chapter} was not found in ${bookSlug}.`);
  }
  const verseTexts = new Map(chapterData.verses.map((item) => [item.verse, item.text]));
  const book = BIBLE_BOOKS[bookSlug];
  if (!book) throw new Error("Unsupported Bible book.");

  const texts: string[] = [];
  for (let verseNumber = firstVerse; verseNumber <= lastVerse; verseNumber += 1) {
    const text = verseTexts.get(verseNumber);
    if (!text) {
      throw new Error(`Verse ${verseNumber} was not found in ${book.name} ${chapter}.`);
    }
    texts.push(text);
  }

  return {
    reference: `${book.name} ${chapter}:${firstVerse === lastVerse ? firstVerse : `${firstVerse}-${lastVerse}`}`,
    bookSlug,
    chapter,
    highlightVerses: Array.from(
      { length: lastVerse - firstVerse + 1 },
      (_, index) => firstVerse + index,
    ),
    text: texts.join(" "),
  };
}
