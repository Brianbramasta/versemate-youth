import { BIBLE_BOOKS, normalizeBibleSlug } from "@/src/shared/lib/bible-books";

export type ParsedBibleReference = {
  bookSlug: string;
  chapter: number;
  highlightVerses: number[];
};

export function sanitizeBibleText(text: string): string {
  return text
    .replace(/[/*]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseBibleReference(reference: string): ParsedBibleReference | null {
  const match = /^(.+?)\s+(\d+):(\d+)(?:-(\d+))?$/.exec(reference.trim());
  if (!match) return null;

  const bookSlug = normalizeBibleSlug(match[1]);
  const chapter = Number(match[2]);
  const firstVerse = Number(match[3]);
  const lastVerse = Number(match[4] ?? firstVerse);

  if (!BIBLE_BOOKS[bookSlug] || !Number.isInteger(chapter) || chapter < 1) return null;
  if (!Number.isInteger(firstVerse) || !Number.isInteger(lastVerse) || lastVerse < firstVerse) return null;

  return {
    bookSlug,
    chapter,
    highlightVerses: Array.from(
      { length: lastVerse - firstVerse + 1 },
      (_, index) => firstVerse + index,
    ),
  };
}
