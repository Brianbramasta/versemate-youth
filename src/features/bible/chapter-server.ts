import "server-only";

import { BIBLE_BOOKS, normalizeBibleSlug } from "@/src/shared/lib/bible-books";
import { readBibleChapter } from "@/src/features/bible/data/sources/bible-data";

export async function getChapter(request: Request) {
  const url = new URL(request.url);
  const rawBook = url.searchParams.get("book");
  const rawChapter = url.searchParams.get("chapter");
  const bookSlug = rawBook ? normalizeBibleSlug(rawBook) : "";
  const chapter = rawChapter ? Number(rawChapter) : NaN;

  if (!BIBLE_BOOKS[bookSlug] || !Number.isInteger(chapter) || chapter < 1) {
    return Response.json(
      { error: "Pasal tidak ditemukan atau nama kitab tidak valid." },
      { status: 400 },
    );
  }

  try {
    const chapterData = await readBibleChapter(bookSlug, chapter);
    if (!chapterData || chapterData.verses.length === 0) {
      return Response.json(
        { error: "Pasal tidak ditemukan atau nama kitab tidak valid." },
        { status: 404 },
      );
    }

    return Response.json(
      chapterData,
      {
        headers: {
          "Cache-Control": "public, max-age=86400, s-maxage=86400",
        },
      },
    );
  } catch (error) {
    console.error("Chapter request failed:", error);
    return Response.json(
      { error: "Pasal tidak ditemukan atau nama kitab tidak valid." },
      { status: 404 },
    );
  }
}
