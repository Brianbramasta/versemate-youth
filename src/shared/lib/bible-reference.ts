import { BIBLE_BOOKS, normalizeBibleSlug } from "@/src/shared/lib/bible-books";

export type ParsedBibleReference = {
  bookSlug: string;
  chapter: number;
  highlightVerses: number[];
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const BOOK_NAMES_PATTERN = Array.from(
  new Set(Object.values(BIBLE_BOOKS).map((book) => book.name)),
)
  .sort((a, b) => b.length - a.length)
  .map(escapeRegex)
  .join("|");

const INLINE_CROSS_REF_REGEX = new RegExp(
  `\\s*(?:${BOOK_NAMES_PATTERN})\\.?(?:\\s+)\\d+[.:]\\d+(?:\\s*[-–—]\\s*\\d+(?:[.:]\\d+)?)?(?:\\s+\\d+)?`,
  "g",
);

export function cleanBibleVerseText(text: string): string {
  return text
    .replace(/[/*]/g, "")
    .replace(INLINE_CROSS_REF_REGEX, "")
    .replace(/\.[\d]+(?:[-–—][\d]+[.:]?[\d]*)?(?:\s+\d+)?\s*$/, "")
    .replace(/\s+/g, " ")
    .replace(/""+/g, '"')
    .trim();
}

export function sanitizeBibleText(text: string): string {
  return cleanBibleVerseText(text);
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
