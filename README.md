# 📖 VerseMate Youth - AI-Powered Contextual Bible Verse Finder

**VerseMate Youth** adalah aplikasi web ringan berbasis AI yang membantu generasi muda menemukan ayat Alkitab (Terjemahan Baru) yang relevan dengan pergumulan sehari-hari menggunakan bahasa natural, lengkap dengan konteks singkat dan ilustrasi praktis yang *relatable*.

🔗 **Live Demo:** [https://versemate.rakitlab.web.id](https://versemate.rakitlab.web.id) 

---

## Latar Belakang Masalah
Aplikasi Alkitab konvensional umumnya hanya mendukung pencarian berbasis kata kunci persis (*exact keyword match*), sementara renungan umum sering kali menggunakan bahasa teologis yang kaku. Anak muda yang sedang mengalami pergumulan spesifik (seperti *overthinking* masa depan, tekanan pekerjaan/kuliah, atau rasa kesepian) membutuhkan referensi firman yang cepat, empatik, dan mudah dipahami konteksnya.

## Fitur Utama
* **Natural Language Search:** Pengguna cukup mengetikkan situasi atau perasaan mereka (maksimal 250 karakter) dengan bahasa sehari-hari.
* **100% Verified Terjemahan Baru (TB) Text:** Menggabungkan kecerdasan kontekstual LLM dengan *lookup* dataset JSON Alkitab lokal (66 kitab di `src/features/bible/data/sources/pl` dan `src/features/bible/data/sources/pb`) sehingga teks ayat terjamin akurat kata per kata tanpa halusinasi AI.
* **Konteks & Ilustrasi Praktis:** Setiap rekomendasi menyajikan tepat 3 kartu ayat yang dilengkapi ringkasan konteks dan analogi kehidupan sehari-hari.
* **Quick Prompts & One-Click Copy:** 4 contoh pergumulan siap klik (*Insecure lihat teman*, *Capek & jalan di tempat*, *Cemas masa depan*, *Kesepian*) serta tombol salin instan lengkap dengan format kutipan ayat, konteks, dan ilustrasi untuk dibagikan ke WhatsApp.
* **Mobile-First & Accessible UI:** Antarmuka bernuansa hangat (`amber` & `stone`) dengan *skeleton loading*, perlindungan *anti-double submit*, dan dukungan `aria-live` untuk aksesibilitas.

---

## Arsitektur & Keputusan Teknis

Untuk menjaga performa tetap cepat, hemat biaya (*free-tier friendly*), dan tahan terhadap *timeout* di lingkungan *serverless* Vercel, aplikasi ini menerapkan beberapa pola arsitektur berikut:

1. **Hybrid AI + Local JSON Lookup (Zero External Latency):**
   * Gemini API berperan memahami konteks bahasa pengguna dan mengembalikan metadata referensi terstruktur (`testament`, `book_slug`, `chapter`, `verse`) menggunakan fitur **Structured Outputs (`responseSchema`)** dengan `temperature: 0.5`.
   * Server feature (`src/features/bible/server.ts`) memvalidasi respons AI menggunakan *type guard* ketat, lalu membaca dataset JSON lokal (`src/features/bible/data/sources/pl/*.json` dan `src/features/bible/data/sources/pb/*.json`) secara *asynchronous* (`node:fs/promises`) untuk menarik teks ayat asli (mendukung ayat tunggal maupun rentang ayat seperti `6-7`). Route Handler di `src/app/api/search-verse/route.ts` tetap tipis.
2. **Resilience, Caching & Quota Protection:**
   * **Server-Side In-Memory Caching:** Menyimpan hasil kueri yang telah dinormalisasi ke dalam `Map` di memori server (TTL 12 jam, kapasitas maksimal 150 entri FIFO, dilengkapi header diagnostik `X-Cache: HIT/MISS`) sehingga permintaan berulang atau klik *Quick Prompts* dilayani dalam 0 ms tanpa memotong kuota AI.
   * **Automatic Model Fallback:** Sistem mencoba model secara berurutan (`gemini-3.5-flash-lite`, `gemini-2.5-flash`, `gemini-2.5-flash-lite`) dengan timeout 4.5 detik per model saat terjadi `429`, `503`, atau timeout. Opsi kunci API cadangan (`GEMINI_FALLBACK_API_KEY`) tetap didukung.
   * **Server-Side IP Rate Limiting:** Menggunakan *sliding-window* berbasis `Map` di memori server untuk membatasi maksimal **10 permintaan per menit per IP** guna mencegah penyalahgunaan kuota API.
   * **Client-Side Request Guard:** Menggunakan `useRef` (`requestInProgress`) dan batas input 250 karakter (divalidasi di *client* dan *server*) untuk mencegah pengiriman *request* ganda.
3. **Server-Side API Security:** Seluruh komunikasi dengan Gemini API diisolasi di dalam Next.js App Router (`Route Handler`) sehingga `GEMINI_API_KEY` tidak pernah terekspos ke *client*.

---

## Tech Stack
* **Framework:** Next.js (App Router) & TypeScript
* **Styling:** Tailwind CSS & Custom SVG Icons
* **AI Engine:** Google Gemini API (`@google/genai`)
* **Data Storage:** Static Local JSON (`src/features/bible/data/sources/pl` & `src/features/bible/data/sources/pb`)
* **Deployment:** Vercel

---

## Cara Menjalankan di Lokal

1. **Clone repositori ini:**
   ```bash
   git clone https://github.com
   cd versemate-youth
   ```

2. **Install dependensi:**
   ```bash
   npm install
   ```

3. **Konfigurasi Environment Variable:**
   Buat file `.env.local` di direktori utama dan masukkan API Key Gemini Anda:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   # Opsional: API key cadangan saat terjadi rate limit (429)
   # GEMINI_FALLBACK_API_KEY=your_secondary_gemini_api_key
   ```

4. **Jalankan server development:**
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000` di browser Anda.

---

## 📸 Tangkapan Layar (Screenshots)
*(Tambahkan 1–2 screenshot tampilan mobile aplikasi Anda di sini)*

---

## 📄 Lisensi & Atribusi
Dibangun untuk tujuan pembelajaran portofolio dan pelayanan komunitas non-komersial. Teks Alkitab Terjemahan Baru (TB) merujuk pada terjemahan Lembaga Alkitab Indonesia (LAI).
