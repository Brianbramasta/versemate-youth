import "server-only";

import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import { createHash } from "node:crypto";
import { BIBLE_BOOKS, normalizeBibleSlug } from "@/src/shared/lib/bible-books";
import {
  readBibleChapter,
  readBibleVerseRange,
} from "@/src/features/bible/data/sources/bible-data";
import { VERSE_SEARCH_BUSY_MESSAGE } from "@/src/features/bible/domain/search-error";

// Batas pemanggilan Gemini dan ukuran cache per proses server.
const RATE_LIMIT = 20;
const WINDOW_MS = 60_000;
const CACHE_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 150;
const CACHE_VERSION = "verse-search-v1";
const MODEL_FALLBACK_CHAIN = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.6-flash",
] as const;
const PER_MODEL_TIMEOUT_MS = 4_500;
const requestsByIp = new Map<string, number[]>();

type VerseData = {
  verses: {
    reference: string;
    bookSlug: string;
    chapter: number;
    highlightVerses: number[];
    text: string;
    context_summary: string;
    practical_illustration: string;
  }[];
};
const verseCache = new Map<string, { value: VerseData; expiresAt: number }>();
const inFlightRequests = new Map<string, Promise<VerseData>>();

type GeneratedVerse = {
  book_slug: string;
  chapter: number;
  verse: string;
  context_summary: string;
  practical_illustration: string;
};

// Membatasi bentuk respons Gemini dan pilihan slug kitab ke daftar yang didukung.
const verseSchema = {
  type: Type.OBJECT,
  properties: {
    verses: {
      type: Type.ARRAY,
      minItems: 3,
      maxItems: 3,
      items: {
        type: Type.OBJECT,
        properties: {
          book_slug: {
            type: Type.STRING,
            format: "enum",
            enum: Object.keys(BIBLE_BOOKS),
          },
          chapter: { type: Type.INTEGER },
          verse: { type: Type.STRING },
          context_summary: { type: Type.STRING },
          practical_illustration: { type: Type.STRING },
        },
        required: ["book_slug", "chapter", "verse", "context_summary", "practical_illustration"],
      },
    },
  },
  required: ["verses"],
};

// Meminta tiga rekomendasi ringkas dari Gemini dalam format JSON terstruktur.
function generateVerses(ai: GoogleGenAI, model: string, query: string) {
  return ai.models.generateContent({
    model,
    contents: `Carikan ayat Alkitab yang relevan dengan pergumulan berikut:\n\n${query}`,
    config: {
      systemInstruction:
        "Kamu adalah teman yang hangat dan empatik untuk anak muda Kristen berbahasa Indonesia. Jangan menghakimi, menggurui, atau membuat janji berlebihan. Berikan tepat 3 referensi ayat yang relevan dengan book_slug valid sesuai schema, nomor pasal, dan ayat sebagai string berupa satu nomor atau rentang berurutan seperti \"6-7\". Tambahkan konteks singkat sesuai konteks Alkitab dan ilustrasi praktis yang dekat dengan kehidupan mahasiswa atau pekerja muda. Masing-masing konteks dan ilustrasi maksimal 20 kata. Jangan menulis atau mengarang teks ayat. Pastikan referensinya benar dan tulis dalam bahasa Indonesia yang natural.",
      responseMimeType: "application/json",
      responseSchema: verseSchema,
      temperature: 0.5,
      maxOutputTokens: 1024, // Lebih hemat daripada 4096
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.MINIMAL, // Pengganti thinkingBudget untuk seri Gemini 3.5
      },
      abortSignal: AbortSignal.timeout(PER_MODEL_TIMEOUT_MS),
    },
  });
}

// Menyamakan format kueri serupa lalu membuat hash agar teks asli tidak disimpan sebagai cache key.
function normalizeCacheKey(query: string): string {
  const normalizedQuery = query.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
  return createHash("sha256")
    .update(`${CACHE_VERSION}:${normalizedQuery}`)
    .digest("hex");
}

// Mengambil cache yang masih berlaku dan memperbarui urutannya untuk kebijakan LRU.
function getCachedVerses(key: string, now: number): VerseData | undefined {
  const entry = verseCache.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= now) {
    verseCache.delete(key);
    return undefined;
  }

  verseCache.delete(key);
  verseCache.set(key, entry);
  return entry.value;
}

// Menyimpan respons sukses dengan TTL dan menjaga cache tetap di bawah batas ukuran.
function setCachedVerses(key: string, value: VerseData, now: number) {
  verseCache.delete(key);
  while (verseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = verseCache.keys().next().value;
    if (oldestKey === undefined) break;
    verseCache.delete(oldestKey);
  }
  verseCache.set(key, { value, expiresAt: now + CACHE_TTL_MS });
}

// Membedakan error yang layak mencoba model berikutnya dari error konfigurasi atau respons fatal.
function isRetryableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;

  const status = "status" in error ? error.status : undefined;
  const name = "name" in error ? error.name : undefined;

  return (
    status === 429 ||
    status === 503 ||
    name === "TimeoutError" ||
    name === "AbortError"
  );
}

// Menolak keluaran terstruktur yang tidak valid sebelum mencari dataset lokal.
function isVerseResult(value: unknown): value is {
  verses: GeneratedVerse[];
} {
  if (!value || typeof value !== "object" || !("verses" in value)) return false;
  const verses = value.verses;
  return (
    Array.isArray(verses) &&
    verses.length === 3 &&
    verses.every(
      (verse) =>
        verse &&
        typeof verse === "object" &&
        typeof verse.book_slug === "string" &&
        Number.isInteger(verse.chapter) &&
        typeof verse.verse === "string" &&
        typeof verse.context_summary === "string" &&
        typeof verse.practical_illustration === "string",
    )
  );
}

// Mengambil teks ayat dari dataset lokal berdasarkan referensi pilihan model.
async function getLocalBibleVerse(verse: GeneratedVerse) {
  const book = BIBLE_BOOKS[verse.book_slug];
  if (!book) {
    throw new Error(`Gemini returned an unsupported Bible book: ${verse.book_slug}.`);
  }
  if (!Number.isInteger(verse.chapter) || verse.chapter < 1 || verse.chapter > 150) {
    throw new Error("Gemini returned an invalid Bible chapter.");
  }

  const verseRange = /^([1-9]\d*)(?:-([1-9]\d*))?$/.exec(verse.verse);
  if (!verseRange) {
    throw new Error("Gemini returned an invalid Bible verse range.");
  }
  const firstVerse = Number(verseRange[1]);
  const lastVerse = Number(verseRange[2] ?? verseRange[1]);
  if (lastVerse < firstVerse || lastVerse > 176) {
    throw new Error("Gemini returned an invalid Bible verse range.");
  }

  return readBibleVerseRange(
    verse.book_slug,
    verse.chapter,
    firstVerse,
    lastVerse,
  );
}

// Membatasi pemanggilan Gemini per IP; cache hit tidak mengurangi jatah ini.
function isRateLimited(ip: string, now: number): boolean {
  const recentRequests = (requestsByIp.get(ip) ?? []).filter(
    (timestamp) => now - timestamp < WINDOW_MS,
  );

  if (recentRequests.length >= RATE_LIMIT) {
    requestsByIp.set(ip, recentRequests);
    return true;
  }

  recentRequests.push(now);
  requestsByIp.set(ip, recentRequests);

  if (requestsByIp.size > 1000) {
    for (const [storedIp, timestamps] of requestsByIp) {
      if (timestamps.every((timestamp) => now - timestamp >= WINDOW_MS)) {
        requestsByIp.delete(storedIp);
      }
    }
  }

  return false;
}

// Memvalidasi request, melayani cache atau proses serentak, lalu memanggil Gemini saat cache miss.
async function executeVerseSearch(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Format permintaan tidak valid." }, { status: 400 });
  }

  const query =
    body && typeof body === "object" && "query" in body && typeof body.query === "string"
      ? body.query.trim()
      : "";

  if (!query) {
    return Response.json({ error: "Ceritakan dulu apa yang sedang kamu rasakan." }, { status: 400 });
  }

  if (query.length > 250) {
    return Response.json({ error: "Ceritamu terlalu panjang. Maksimal 250 karakter ya." }, { status: 400 });
  }

  if (
    process.env.NODE_ENV === "development" &&
    process.env.VERSE_SEARCH_DEBUG_MODE === "true"
  ) {
    return Response.json(
      { error: VERSE_SEARCH_BUSY_MESSAGE },
      { status: 503 },
    );
  }

  const cacheKey = normalizeCacheKey(query);
  const cachedResult = getCachedVerses(cacheKey, Date.now());
  if (cachedResult) {
    return Response.json(
      { ...cachedResult, cache: true },
      { headers: { "X-Cache": "HIT" } },
    );
  }

  let generation = inFlightRequests.get(cacheKey);
  const isCoalesced = generation !== undefined;

  if (!generation) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error("GEMINI_API_KEY is not configured.");
      return Response.json(
        { error: "Layanan ayat belum siap. Coba lagi nanti ya." },
        { status: 500 },
      );
    }

    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip")?.trim() ||
      "unknown";

    if (isRateLimited(ip, Date.now())) {
      return Response.json(
        { error: "Tarik napas dulu ya, coba cari ayat lagi dalam 1 menit." },
        { status: 429 },
      );
    }

    generation = (async (): Promise<VerseData> => {
      const ai = new GoogleGenAI({ apiKey });
      const fallbackKey = process.env.GEMINI_FALLBACK_API_KEY;
      const fallbackAI =
        fallbackKey && fallbackKey !== apiKey
          ? new GoogleGenAI({ apiKey: fallbackKey })
          : ai;
      let response;
      let lastError: unknown;

      for (const [index, model] of MODEL_FALLBACK_CHAIN.entries()) {
        try {
          const modelAI = index === 0 ? ai : fallbackAI;
          response = await generateVerses(modelAI, model, query);
          break;
        } catch (error) {
          lastError = error;
          if (!isRetryableError(error)) throw error;

          console.warn(
            `[GeminiFallback] Model ${model} gagal/limit, mencoba model berikutnya...`,
          );
        }
      }

      if (!response) {
        console.error("[GeminiFallback] Semua model cadangan gagal:", lastError);
        throw new Error(VERSE_SEARCH_BUSY_MESSAGE);
      }

      if (!response.text) {
        throw new Error("Gemini returned an empty response.");
      }

      const result: unknown = JSON.parse(response.text);
      if (!isVerseResult(result)) {
        throw new Error("Gemini returned an invalid verse response.");
      }

      const verses = await Promise.all(
        result.verses.map(async (verse) => ({
          ...(await getLocalBibleVerse(verse)),
          context_summary: verse.context_summary,
          practical_illustration: verse.practical_illustration,
        })),
      );

      return { verses };
    })();
    inFlightRequests.set(cacheKey, generation);
  }

  try {
    const result = await generation;
    if (!isCoalesced) setCachedVerses(cacheKey, result, Date.now());
    return Response.json(
      { ...result, cache: false },
      {
        headers: { "X-Cache": isCoalesced ? "COALESCED" : "MISS" },
      },
    );
  } catch (error) {
    console.error("Verse search failed:", error);
    if (
      error instanceof Error &&
      error.message === VERSE_SEARCH_BUSY_MESSAGE
    ) {
      return Response.json(
        { error: error.message },
        { status: 503 },
      );
    }
    return Response.json(
      { error: "Maaf, ayat belum bisa ditemukan sekarang. Coba lagi beberapa saat ya." },
      { status: 500 },
    );
  } finally {
    if (!isCoalesced && inFlightRequests.get(cacheKey) === generation) {
      inFlightRequests.delete(cacheKey);
    }
  }
}

async function executeChapter(request: Request) {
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

    return Response.json(chapterData, {
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=86400" },
    });
  } catch (error) {
    console.error("Chapter request failed:", error);
    return Response.json(
      { error: "Pasal tidak ditemukan atau nama kitab tidak valid." },
      { status: 404 },
    );
  }
}

export const GeminiVerseSource = {
  searchVerses: executeVerseSearch,
  getChapter: executeChapter,
};
