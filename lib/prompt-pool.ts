export type PromptCategory = "karier" | "relasi" | "mental" | "iman";

export type PromptItem = {
  label: string;
  prompt: string;
  category: PromptCategory;
  keywords: string[];
};

export const SEARCH_HISTORY_KEY = "versemate_search_history";
export const MAX_SEARCH_HISTORY = 5;

export const PROMPT_POOL: PromptItem[] = [
  { label: "Tertinggal dari teman", prompt: "Lagi insecure lihat pencapaian teman di sosial media.", category: "mental", keywords: ["teman", "sosial media", "insecure", "tertinggal"] },
  { label: "Kerja terasa jalan di tempat", prompt: "Capek banget sama kerjaan, ngerasa jalan di tempat.", category: "karier", keywords: ["kerja", "capek", "karier", "jalan di tempat"] },
  { label: "Cemas masa depan", prompt: "Lagi cemas mikirin masa depan dan kuliah.", category: "karier", keywords: ["masa depan", "cemas", "kuliah", "kampus"] },
  { label: "Merasa kesepian", prompt: "Ngerasa kesepian dan gak ada yang ngerti.", category: "relasi", keywords: ["kesepian", "sendiri", "teman", "enggak dipahami"] },
  { label: "Takut gagal", prompt: "Takut gagal saat harus ambil keputusan besar.", category: "mental", keywords: ["takut", "gagal", "keputusan", "kegagalan"] },
  { label: "Mencari arah karier", prompt: "Bingung memilih jurusan atau jalur karier yang tepat.", category: "karier", keywords: ["jurusan", "karier", "kerja", "jalur"] },
  { label: "Hubungan membingungkan", prompt: "Hubungan pertemanan atau pacaran lagi bikin bingung.", category: "relasi", keywords: ["hubungan", "pacaran", "teman", "dekat"] },
  { label: "Berantem sama orang tua", prompt: "Lagi ada konflik dan susah komunikasi sama orang tua.", category: "relasi", keywords: ["ortu", "orang tua", "keluarga", "konflik"] },
  { label: "Burnout", prompt: "Ngerasa burnout dan kehilangan semangat menjalani hari.", category: "mental", keywords: ["burnout", "capek", "lelah", "semangat"] },
  { label: "Sulit bersyukur", prompt: "Sulit bersyukur karena terus membandingkan diri.", category: "iman", keywords: ["syukur", "bersyukur", "banding", "gratitude"] },
  { label: "Doa belum dijawab", prompt: "Doa yang sudah lama kupanjatkan belum juga dijawab.", category: "iman", keywords: ["doa", "jawaban", "iman", "menunggu"] },
  { label: "Merasa tidak cukup", prompt: "Merasakan aku tidak cukup dan sering merasa kurang layak.", category: "mental", keywords: ["kurang", "layak", "tidak cukup", "percaya diri"] },
  { label: "Ditinggal teman", prompt: "Sedih karena sahabat atau teman-teman menjauh.", category: "relasi", keywords: ["sahabat", "ditinggal", "menjauh", "persahabatan"] },
  { label: "Tekanan tugas", prompt: "Banyak tugas dan tenggat waktu membuatku kewalahan.", category: "karier", keywords: ["tugas", "kuliah", "deadline", "waktu", "kewalahan"] },
  { label: "Takut masa depan", prompt: "Takut tentang pekerjaan dan kehidupan setelah lulus.", category: "karier", keywords: ["lulus", "pekerjaan", "masa depan", "takut"] },
  { label: "Jauh dari Tuhan", prompt: "Aku merasa jauh dari Tuhan dan sulit kembali dekat.", category: "iman", keywords: ["tuhan", "jauh", "doa", "iman"] },
  { label: "Dibandingkan orang tua", prompt: "Sakit hati saat orang tua membandingkan aku dengan orang lain.", category: "relasi", keywords: ["dibandingkan", "orang tua", "keluarga", "kalah"] },
  { label: "Ragu keputusan", prompt: "Aku ragu apakah keputusan yang kuambil sudah tepat.", category: "iman", keywords: ["ragu", "keputusan", "tuhan", "arah"] },
];

function getSeedValue(seed = 0): number {
  let hash = 0;
  for (const character of `${seed}`) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  }
  return hash;
}

export function getDailyPromptSeed(): number {
  const date = new Date();
  const dateKey = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  let hash = 0;
  for (const character of dateKey) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  }
  return hash;
}

function shuffledPool(seed: number): PromptItem[] {
  return [...PROMPT_POOL]
    .map((item, index) => ({ item, sort: ((seed + index * 2654435761) >>> 0) }))
    .sort((a, b) => a.sort - b.sort)
    .map(({ item }) => item);
}

export function getPersonalizedPrompts(
  history: string[],
  seed = 0,
  excludedPrompts: string[] = [],
): PromptItem[] {
  const normalizedHistory = history.map((item) => item.toLowerCase());
  const normalizedExcluded = excludedPrompts.map((item) => item.toLowerCase());

  const categoryScores = (["karier", "relasi", "mental", "iman"] as PromptCategory[])
    .map((category) => {
      const categoryItems = PROMPT_POOL.filter((item) => item.category === category);
      const score = categoryItems.reduce(
        (total, item) =>
          total +
          item.keywords.reduce(
            (keywordTotal, keyword) =>
              keywordTotal +
              normalizedHistory.reduce(
                (historyTotal, historyItem) =>
                  historyTotal + (historyItem.includes(keyword.toLowerCase()) ? 1 : 0),
                0,
              ),
            0,
          ),
        0,
      );
      return { category, score };
    })
    .sort((a, b) => b.score - a.score);

  const relevantCategory = categoryScores[0].score > 0 ? categoryScores[0].category : null;
  const selected: PromptItem[] = [];
  const usedPrompts = new Set(normalizedHistory);

  if (relevantCategory) {
    const relevantItems = shuffledPool(getSeedValue(seed)).filter(
      (item) =>
        item.category === relevantCategory &&
        !usedPrompts.has(item.prompt.toLowerCase()) &&
        !normalizedExcluded.includes(item.prompt.toLowerCase()),
    );
    selected.push(...relevantItems.slice(0, 2));
  }

  const remaining = shuffledPool(getSeedValue(seed) + 17).filter((item) => {
    if (selected.includes(item)) return false;
    if (usedPrompts.has(item.prompt.toLowerCase())) return false;
    if (normalizedExcluded.includes(item.prompt.toLowerCase())) return false;
    return relevantCategory ? item.category !== relevantCategory : true;
  });
  selected.push(...remaining.slice(0, 4 - selected.length));

  return selected;
}
