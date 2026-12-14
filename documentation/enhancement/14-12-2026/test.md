# 🔄 Dokumentasi Perbaikan: Automatic Model Fallback (Gemini API 5 RPM)

Dokumentasi ini menjelaskan solusi penanganan batas kuota *Requests Per Minute* (5 RPM) pada paket gratis Gemini API saat aplikasi diakses oleh banyak pengguna secara bersamaan (misalnya 10+ *request* dalam 1 menit).

---

## 1. Masalah & Solusi

* **Masalah**: Pada tier gratis Gemini API, satu model memiliki batas ketat (misalnya 5 RPM). Jika 10 pengguna mencari ayat pada menit yang sama, 5 permintaan pertama berhasil, sedangkan 5 permintaan berikutnya gagal dengan error HTTP `429 (Too Many Requests)`.
* **Solusi**: Menerapkan **Sequential Model Fallback Chain** di sisi server (`GeminiVerseSource.ts`). Karena batas RPM dihitung per model, server akan otomatis mencoba model cadangan lain dalam satu kali permintaan HTTP tanpa perlu klik ulang dari pengguna.

---

## 2. Diagram Alur Eksekusi Fallback

```mermaid
flowchart TD
    Start(["User Klik Cari Ayat (1x Request)"]) --> CheckCache{"Cek Cache & Coalescing"}
    CheckCache -- "HIT" --> ReturnSuccess(["Kembalikan Hasil (0 Kuota Terpakai)"])
    CheckCache -- "MISS" --> Model1["Coba Model 1: gemini-3.5-flash-lite"]

    Model1 -- "Sukses" --> SaveCache["Simpan ke LRU Cache"] --> ReturnSuccess
    Model1 -- "Error 429 / Timeout (4.5s)" --> Model2["Coba Model 2: gemini-2.5-flash"]
    Model1 -- "Error Fatal (400 / 401)" --> ThrowFatal(["Hentikan & Lempar Error"])

    Model2 -- "Sukses" --> SaveCache
    Model2 -- "Error 429 / Timeout (4.5s)" --> Model3["Coba Model 3: gemini-2.5-flash-lite"]

    Model3 -- "Sukses" --> SaveCache
    Model3 -- "Gagal / Semua Penuh" --> ThrowFriendly(["Kembalikan Pesan Ramah: Coba lagi 30 detik"])
```

---

## 3. Aturan & Batasan Penting

1. **Eksekusi Berurutan (*Sequential*), Bukan Paralel**:
   * Server memanggil model pertama terlebih dahulu. Model kedua dan ketiga **tidak disentuh** jika model pertama berhasil, sehingga kuota model cadangan tetap utuh.
2. **Maksimal 3–4 Model dalam Daftar**:
   * Membatasi daftar cadangan maksimal 3–4 model mencegah total waktu tunggu melewati batas eksekusi *serverless* Vercel (10–15 detik) yang dapat memicu `504 Gateway Timeout`.
3. **Timeout Singkat Per Model (`4.5 detik`)**:
   * Menggunakan `AbortSignal.timeout(4500)` agar satu model yang sedang lambat tidak menghabiskan seluruh jatah waktu tunggu sebelum sempat pindah ke model cadangan.
4. **Filter Jenis Error (*Retryable vs Fatal*)**:
   * Perpindahan model **hanya** dilakukan jika terjadi limit kuota (`429`), server sibuk (`503`), atau `TimeoutError`. Jika error disebabkan oleh API Key salah (`401`) atau skema JSON tidak valid (`400`), proses langsung dihentikan.

---

## 4. Implementasi Kode (`GeminiVerseSource.ts`)

```ts
import "server-only";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

// Urutan prioritas model: dari yang paling cepat & hemat ke model cadangan stabil
const MODEL_FALLBACK_CHAIN = [
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
] as const;

const PER_MODEL_TIMEOUT_MS = 4500;

// Mengecek apakah error layak dicoba ulang menggunakan model cadangan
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

// Menjalankan pemanggilan Gemini secara berurutan melewati daftar fallback
export async function generateVersesWithFallback(
  ai: GoogleGenAI,
  query: string,
  verseSchema: unknown,
) {
  let lastError: unknown;

  for (const model of MODEL_FALLBACK_CHAIN) {
    try {
      return await ai.models.generateContent({
        model,
        contents: `Carikan ayat Alkitab yang relevan dengan pergumulan berikut:\n\n${query}`,
        config: {
          systemInstruction:
            "Kamu adalah teman yang hangat dan empatik untuk anak muda Kristen berbahasa Indonesia. Jangan menghakimi, menggurui, atau membuat janji berlebihan. Berikan tepat 3 referensi ayat yang relevan dengan book_slug valid sesuai schema, nomor pasal, dan ayat sebagai string berupa satu nomor atau rentang berurutan seperti \"6-7\". Tambahkan konteks singkat sesuai konteks Alkitab dan ilustrasi praktis yang dekat dengan kehidupan mahasiswa atau pekerja muda. Masing-masing konteks dan ilustrasi maksimal 20 kata. Jangan menulis atau mengarang teks ayat. Pastikan referensinya benar dan tulis dalam bahasa Indonesia yang natural.",
          responseMimeType: "application/json",
          responseSchema: verseSchema,
          temperature: 0.5,
          maxOutputTokens: 1024,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MINIMAL,
          },
          abortSignal: AbortSignal.timeout(PER_MODEL_TIMEOUT_MS),
        },
      });
    } catch (error) {
      lastError = error;

      // Jika bukan error kuota atau timeout, langsung hentikan loop
      if (!isRetryableError(error)) {
        throw error;
      }

      // Lanjut ke model berikutnya di dalam MODEL_FALLBACK_CHAIN
      console.warn(`[GeminiFallback] Model ${model} gagal/limit, mencoba model berikutnya...`);
    }
  }

  // Pesan ramah pengguna jika seluruh model dalam chain sedang penuh
  console.error("[GeminiFallback] Semua model cadangan gagal:", lastError);
  throw new Error(
    "Teman-teman lagi ramai mencari ayat nih. Tunggu sekitar 30 detik lalu coba cari lagi ya.",
  );
}
```

---

## 5. Catatan Integrasi dengan Cache Key

* Karena sekarang hasil dapat berasal dari beberapa model berbeda di dalam `MODEL_FALLBACK_CHAIN`, ubah pembentukan *cache key* di `normalizeCacheKey()` agar **tidak lagi menyertakan nama satu model spesifik** (`PRIMARY_MODEL`):
  ```ts
  // Sebelum: `${CACHE_VERSION}:${PRIMARY_MODEL}:${normalizedQuery}`
  // Sesudah:
  return createHash("sha256")
    .update(`${CACHE_VERSION}:${normalizedQuery}`)
    .digest("hex");
  ```
* Dengan cara ini, hasil pencarian yang sukses dari model cadangan (`gemini-2.5-flash`) tetap bisa dipakai untuk melayani permintaan berikutnya tanpa duplikasi entri cache.
