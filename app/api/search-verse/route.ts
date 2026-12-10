import { GoogleGenAI, Type } from "@google/genai";
import * as cheerio from "cheerio";

const RATE_LIMIT = 10;
const WINDOW_MS = 60_000;
const requestsByIp = new Map<string, number[]>();

const BIBLE_BOOKS: Record<string, string> = {
  Kej: "Kejadian",
  Kel: "Keluaran",
  Im: "Imamat",
  Bil: "Bilangan",
  Ul: "Ulangan",
  Yos: "Yosua",
  Hak: "Hakim-hakim",
  Rut: "Rut",
  "1Sam": "1 Samuel",
  "2Sam": "2 Samuel",
  "1Raj": "1 Raja-raja",
  "2Raj": "2 Raja-raja",
  "1Taw": "1 Tawarikh",
  "2Taw": "2 Tawarikh",
  Ezr: "Ezra",
  Neh: "Nehemia",
  Est: "Ester",
  Ayb: "Ayub",
  Mzm: "Mazmur",
  Ams: "Amsal",
  Pkh: "Pengkhotbah",
  Kid: "Kidung Agung",
  Yes: "Yesaya",
  Yer: "Yeremia",
  Rat: "Ratapan",
  Yeh: "Yehezkiel",
  Dan: "Daniel",
  Hos: "Hosea",
  Yl: "Yoel",
  Am: "Amos",
  Ob: "Obaja",
  Yun: "Yunus",
  Mi: "Mikha",
  Nah: "Nahum",
  Hab: "Habakuk",
  Zef: "Zefanya",
  Hag: "Hagai",
  Zak: "Zakharia",
  Mal: "Maleakhi",
  Mat: "Matius",
  Mrk: "Markus",
  Luk: "Lukas",
  Yoh: "Yohanes",
  Kis: "Kisah Para Rasul",
  Rm: "Roma",
  "1Kor": "1 Korintus",
  "2Kor": "2 Korintus",
  Gal: "Galatia",
  Ef: "Efesus",
  Flp: "Filipi",
  Kol: "Kolose",
  "1Tes": "1 Tesalonika",
  "2Tes": "2 Tesalonika",
  "1Tim": "1 Timotius",
  "2Tim": "2 Timotius",
  Tit: "Titus",
  Flm: "Filemon",
  Ibr: "Ibrani",
  Yak: "Yakobus",
  "1Ptr": "1 Petrus",
  "2Ptr": "2 Petrus",
  "1Yoh": "1 Yohanes",
  "2Yoh": "2 Yohanes",
  "3Yoh": "3 Yohanes",
  Yud: "Yudas",
  Why: "Wahyu",
};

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
          book_abbr: { type: Type.STRING },
          chapter: { type: Type.INTEGER },
          verse: { type: Type.INTEGER },
          context_summary: { type: Type.STRING },
          practical_illustration: { type: Type.STRING },
        },
        required: ["book_abbr", "chapter", "verse", "context_summary", "practical_illustration"],
      },
    },
  },
  required: ["verses"],
};

function generateVerses(ai: GoogleGenAI, model: string, query: string) {
  return ai.models.generateContent({
    model,
    contents: `Carikan ayat Alkitab yang relevan dengan pergumulan berikut:\n\n${query}`,
    config: {
      systemInstruction:
        `Kamu adalah teman yang hangat dan empatik untuk anak muda Kristen berbahasa Indonesia. Jangan menghakimi, menggurui, atau membuat janji berlebihan. Berikan tepat 3 ayat Alkitab tunggal (bukan rentang ayat) yang relevan. Untuk setiap ayat, berikan singkatan kitab SABDA yang tepat dari daftar ini: ${Object.keys(BIBLE_BOOKS).join(", ")}; nomor pasal dan nomor ayat; konteks singkat sesuai konteks Alkitab; serta ilustrasi praktis yang dekat dengan kehidupan mahasiswa atau pekerja muda. Jangan menulis atau mengarang teks ayat. Pastikan singkatan kitab dan nomor pasal/ayat membentuk referensi yang benar. Tulis ringkasan dan ilustrasi dalam bahasa Indonesia yang natural dan ringkas.`,
      responseMimeType: "application/json",
      responseSchema: verseSchema,
      temperature: 0.5,
    },
  });
}

function isRateLimitError(error: unknown): boolean {
  return (
    error !== null &&
    typeof error === "object" &&
    "status" in error &&
    error.status === 429
  );
}

function isVerseResult(value: unknown): value is {
  verses: {
    book_abbr: string;
    chapter: number;
    verse: number;
    context_summary: string;
    practical_illustration: string;
  }[];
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
        typeof verse.book_abbr === "string" &&
        Number.isInteger(verse.chapter) &&
        Number.isInteger(verse.verse) &&
        typeof verse.context_summary === "string" &&
        typeof verse.practical_illustration === "string",
    )
  );
}

async function fetchTBVerse(verse: {
  book_abbr: string;
  chapter: number;
  verse: number;
}) {
  const bookName = BIBLE_BOOKS[verse.book_abbr];
  if (!bookName || verse.chapter < 1 || verse.chapter > 150 || verse.verse < 1 || verse.verse > 176) {
    throw new Error("Gemini returned an unsupported Bible reference.");
  }

  const url = `https://alkitab.mobi/tb/${verse.book_abbr}/${verse.chapter}/${verse.verse}/`;
  const response = await fetch(url, { signal: AbortSignal.timeout(3000) });
  if (!response.ok) {
    throw new Error(`Alkitab.mobi returned HTTP ${response.status} for ${bookName}.`);
  }

  const html = await response.text();
  const $ = cheerio.load(html);
  const paragraph = $("p")
    .filter((_, element) => $(element).find(".reftext").first().text().trim() === "TB:")
    .first();
  const text = paragraph.find(".reftext").remove().end().text().trim();

  if (!text) {
    throw new Error(`Could not find TB text for ${bookName} ${verse.chapter}:${verse.verse}.`);
  }

  return {
    reference: `${bookName} ${verse.chapter}:${verse.verse}`,
    text,
  };
}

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

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("GEMINI_API_KEY is not configured.");
    return Response.json(
      { error: "Layanan ayat belum siap. Coba lagi nanti ya." },
      { status: 500 },
    );
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    let response;

    try {
      response = await generateVerses(ai, "gemini-2.5-flash", query);
    } catch (error) {
      if (!isRateLimitError(error)) throw error;

      const fallbackKey = process.env.GEMINI_FALLBACK_API_KEY || apiKey;
      const fallbackAI =
        fallbackKey === apiKey ? ai : new GoogleGenAI({ apiKey: fallbackKey });
      response = await generateVerses(fallbackAI, "gemini-2.5-flash-lite", query);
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
        ...(await fetchTBVerse(verse)),
        context_summary: verse.context_summary,
        practical_illustration: verse.practical_illustration,
      })),
    );

    return Response.json({ verses });
  } catch (error) {
    console.error("Verse search failed:", error);
    return Response.json(
      { error: "Maaf, ayat belum bisa ditemukan sekarang. Coba lagi beberapa saat ya." },
      { status: 500 },
    );
  }
}
