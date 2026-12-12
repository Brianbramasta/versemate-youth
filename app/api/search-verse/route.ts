import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Batas pemanggilan Gemini dan ukuran cache per proses server.
const RATE_LIMIT = 20;
const WINDOW_MS = 60_000;
const CACHE_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 150;
const CACHE_VERSION = "verse-search-v1";
const PRIMARY_MODEL = "gemini-3.5-flash-lite";
const requestsByIp = new Map<string, number[]>();
export const preferredRegion = "sin1";

type VerseData = {
  verses: {
    reference: string;
    text: string;
    context_summary: string;
    practical_illustration: string;
  }[];
};
const verseCache = new Map<string, { value: VerseData; expiresAt: number }>();
const inFlightRequests = new Map<string, Promise<VerseData>>();

// Memetakan ID kitab yang valid ke dataset lokal dan nama tampilannya.
const BIBLE_BOOKS: Record<string, { testament: "pl" | "pb"; name: string }> = {
  kejadian: { testament: "pl", name: "Kejadian" },
  keluaran: { testament: "pl", name: "Keluaran" },
  imamat: { testament: "pl", name: "Imamat" },
  bilangan: { testament: "pl", name: "Bilangan" },
  ulangan: { testament: "pl", name: "Ulangan" },
  yosua: { testament: "pl", name: "Yosua" },
  hakim_hakim: { testament: "pl", name: "Hakim-hakim" },
  rut: { testament: "pl", name: "Rut" },
  "1_samuel": { testament: "pl", name: "1 Samuel" },
  "2_samuel": { testament: "pl", name: "2 Samuel" },
  "1_raja_raja": { testament: "pl", name: "1 Raja-raja" },
  "2_raja_raja": { testament: "pl", name: "2 Raja-raja" },
  "1_tawarikh": { testament: "pl", name: "1 Tawarikh" },
  "2_tawarikh": { testament: "pl", name: "2 Tawarikh" },
  ezra: { testament: "pl", name: "Ezra" },
  nehemia: { testament: "pl", name: "Nehemia" },
  ester: { testament: "pl", name: "Ester" },
  ayub: { testament: "pl", name: "Ayub" },
  mazmur: { testament: "pl", name: "Mazmur" },
  amsal: { testament: "pl", name: "Amsal" },
  pengkotbah: { testament: "pl", name: "Pengkhotbah" },
  kidung_agung: { testament: "pl", name: "Kidung Agung" },
  yesaya: { testament: "pl", name: "Yesaya" },
  yeremia: { testament: "pl", name: "Yeremia" },
  ratapan: { testament: "pl", name: "Ratapan" },
  yehezkiel: { testament: "pl", name: "Yehezkiel" },
  daniel: { testament: "pl", name: "Daniel" },
  hosea: { testament: "pl", name: "Hosea" },
  yoel: { testament: "pl", name: "Yoel" },
  amos: { testament: "pl", name: "Amos" },
  obaja: { testament: "pl", name: "Obaja" },
  yunus: { testament: "pl", name: "Yunus" },
  mikha: { testament: "pl", name: "Mikha" },
  nahum: { testament: "pl", name: "Nahum" },
  habakuk: { testament: "pl", name: "Habakuk" },
  zefanya: { testament: "pl", name: "Zefanya" },
  hagai: { testament: "pl", name: "Hagai" },
  zakaria: { testament: "pl", name: "Zakharia" },
  maleakhi: { testament: "pl", name: "Maleakhi" },
  matius: { testament: "pb", name: "Matius" },
  markus: { testament: "pb", name: "Markus" },
  lukas: { testament: "pb", name: "Lukas" },
  yohanes: { testament: "pb", name: "Yohanes" },
  kisah_para_rasul: { testament: "pb", name: "Kisah Para Rasul" },
  roma: { testament: "pb", name: "Roma" },
  "1_korintus": { testament: "pb", name: "1 Korintus" },
  "2_korintus": { testament: "pb", name: "2 Korintus" },
  galatia: { testament: "pb", name: "Galatia" },
  efesus: { testament: "pb", name: "Efesus" },
  filipi: { testament: "pb", name: "Filipi" },
  kolose: { testament: "pb", name: "Kolose" },
  "1_tesalonika": { testament: "pb", name: "1 Tesalonika" },
  "2_tesalonika": { testament: "pb", name: "2 Tesalonika" },
  "1_timotius": { testament: "pb", name: "1 Timotius" },
  "2_timotius": { testament: "pb", name: "2 Timotius" },
  titus: { testament: "pb", name: "Titus" },
  filemon: { testament: "pb", name: "Filemon" },
  ibrani: { testament: "pb", name: "Ibrani" },
  yakobus: { testament: "pb", name: "Yakobus" },
  "1_petrus": { testament: "pb", name: "1 Petrus" },
  "2_petrus": { testament: "pb", name: "2 Petrus" },
  "1_yohanes": { testament: "pb", name: "1 Yohanes" },
  "2_yohanes": { testament: "pb", name: "2 Yohanes" },
  "3_yohanes": { testament: "pb", name: "3 Yohanes" },
  yudas: { testament: "pb", name: "Yudas" },
  wahyu: { testament: "pb", name: "Wahyu" },
};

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

    },
  });
}

// Menyamakan format kueri serupa lalu membuat hash agar teks asli tidak disimpan sebagai cache key.
function normalizeCacheKey(query: string): string {
  const normalizedQuery = query.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
  return createHash("sha256")
    .update(`${CACHE_VERSION}:${PRIMARY_MODEL}:${normalizedQuery}`)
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

// Mendeteksi error kuota Gemini agar model cadangan dapat digunakan.
function isRateLimitError(error: unknown): boolean {
  return (
    error !== null &&
    typeof error === "object" &&
    "status" in error &&
    error.status === 429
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

// Memastikan file JSON Alkitab memiliki struktur utama yang diharapkan.
function isBibleBookFile(value: unknown, bookSlug: string): value is {
  book: string;
  chapters: Record<string, unknown>;
} {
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

  const filePath = join(process.cwd(), "lib", book.testament, `${verse.book_slug}.json`);
  const content = await readFile(filePath, "utf8");
  const data: unknown = JSON.parse(content);
  if (!isBibleBookFile(data, verse.book_slug)) {
    throw new Error(`The local Bible data for ${verse.book_slug} has an invalid structure.`);
  }

  const chapterVerses = data.chapters[String(verse.chapter)];
  if (!Array.isArray(chapterVerses)) {
    throw new Error(`Chapter ${verse.chapter} was not found in ${verse.book_slug}.`);
  }

  const verseTexts = new Map<number, string>();
  for (const item of chapterVerses) {
    if (item && typeof item === "object" && "verse" in item && "text" in item) {
      const verseNumber = item.verse;
      const text = item.text;
      if (typeof verseNumber === "number" && Number.isInteger(verseNumber) && typeof text === "string") {
        verseTexts.set(verseNumber, text);
      }
    }
  }

  const texts: string[] = [];
  for (let verseNumber = firstVerse; verseNumber <= lastVerse; verseNumber += 1) {
    const text = verseTexts.get(verseNumber);
    if (!text) {
      throw new Error(
        `Verse ${verseNumber} was not found in ${book.name} ${verse.chapter}.`,
      );
    }
    texts.push(text);
  }

  return {
    reference: `${book.name} ${verse.chapter}:${firstVerse === lastVerse ? firstVerse : `${firstVerse}-${lastVerse}`}`,
    text: texts.join(" "),
  };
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
export async function POST(request: Request) {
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
      let response;

      try {
        response = await generateVerses(ai, PRIMARY_MODEL, query);
      } catch (error) {
        if (!isRateLimitError(error)) throw error;

        const fallbackKey = process.env.GEMINI_FALLBACK_API_KEY || apiKey;
        const fallbackAI =
          fallbackKey === apiKey ? ai : new GoogleGenAI({ apiKey: fallbackKey });
        response = await generateVerses(fallbackAI, "gemini-3.5-flash", query);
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
