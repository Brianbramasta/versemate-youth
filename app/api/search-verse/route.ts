import { GoogleGenAI, Type } from "@google/genai";

const RATE_LIMIT = 10;
const WINDOW_MS = 60_000;
const requestsByIp = new Map<string, number[]>();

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
          reference: { type: Type.STRING },
          text: { type: Type.STRING },
          context_summary: { type: Type.STRING },
          practical_illustration: { type: Type.STRING },
        },
        required: ["reference", "text", "context_summary", "practical_illustration"],
      },
    },
  },
  required: ["verses"],
};

function isVerseResult(value: unknown): value is {
  verses: {
    reference: string;
    text: string;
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
        typeof verse.reference === "string" &&
        typeof verse.text === "string" &&
        typeof verse.context_summary === "string" &&
        typeof verse.practical_illustration === "string",
    )
  );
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

  if (query.length > 300) {
    return Response.json({ error: "Ceritamu terlalu panjang. Maksimal 300 karakter ya." }, { status: 400 });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";

  if (isRateLimited(ip, Date.now())) {
    return Response.json(
      { error: "Kamu sudah mencoba cukup banyak. Tunggu sebentar lalu coba lagi ya." },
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
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Carikan ayat Alkitab yang relevan dengan pergumulan berikut:\n\n${query}`,
      config: {
        systemInstruction:
          "Kamu adalah teman yang hangat dan empatik untuk anak muda Kristen berbahasa Indonesia. Jangan menghakimi, menggurui, atau membuat janji berlebihan. Berikan tepat 3 ayat Alkitab yang relevan. Gunakan teks Terjemahan Baru (TB) dengan setepat mungkin, sertakan referensi yang benar, konteks singkat sesuai konteks Alkitab, dan ilustrasi praktis yang terasa dekat dengan kehidupan mahasiswa atau pekerja muda. Jangan mengarang ayat atau kutipan. Tulis semua ringkasan dan ilustrasi dalam bahasa Indonesia yang natural dan ringkas.",
        responseMimeType: "application/json",
        responseSchema: verseSchema,
        temperature: 0.5,
      },
    });

    if (!response.text) {
      throw new Error("Gemini returned an empty response.");
    }

    const result: unknown = JSON.parse(response.text);
    if (!isVerseResult(result)) {
      throw new Error("Gemini returned an invalid verse response.");
    }

    return Response.json(result);
  } catch (error) {
    console.error("Verse search failed:", error);
    return Response.json(
      { error: "Maaf, ayat belum bisa ditemukan sekarang. Coba lagi beberapa saat ya." },
      { status: 500 },
    );
  }
}
