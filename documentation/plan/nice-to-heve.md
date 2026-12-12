# Roadmap & Ide Pengembangan VerseMate Youth (Future Backlog)

Dokumen ini berisi kumpulan ide pengembangan jangka menengah untuk **VerseMate Youth** yang berfokus pada **peningkatan retensi pengguna tanpa menambah beban infrastruktur database** serta **optimalisasi keandalan serverless**.

---

## 1. Fitur Viralitas & Berbagi (Pertumbuhan Organik)
Saat ini, fitur berbagi baru sebatas menyalin teks ke clipboard. Karena target penggunanya adalah anak muda (17–28 tahun) dan pemimpin komsel, konten visual jauh lebih mudah menyebar:

- [ ] **Generate Gambar Ayat (Share to IG Story / WA Status)**
  - Gunakan `html-to-image` atau `@vercel/og` di sisi client/edge untuk mengubah kartu ayat menjadi gambar estetik siap unggah, lengkap dengan watermark halus aplikasi.
- [ ] **Mode Pemimpin Komsel (Icebreaker / Pertanyaan Diskusi)**
  - Tambahkan toggle atau tombol opsional di setiap kartu untuk memunculkan 1–2 pertanyaan diskusi singkat berdasarkan ayat tersebut, sesuai dengan persona kedua di PRD.

---

## 2. Pengalaman Pengguna & Retensi Tanpa Login
Menjaga prinsip *tanpa login dan tanpa database* membuat aplikasi tetap ringan dan minim biaya perawatan:

- [ ] **Fitur "Ayat Favorit / Bookmark" Lokal**
  - Selain 5 riwayat pencarian terakhir, sediakan tombol simpan (ikon hati/bookmark) di kartu hasil yang disimpan terpisah di `localStorage` atau `IndexedDB` agar ayat yang berkesan tidak tergeser oleh pencarian baru (lengkap dengan opsi Ekspor/Impor JSON).
- [ ] **Kontrol Gaya Bahasa / Tone**
  - Berikan opsi pilihan nada jawaban sebelum mencari, misalnya *"Tenang & Menghibur"* (untuk yang sedang lelah/overthinking) atau *"Tegas & Memotivasi"* (untuk yang butuh dorongan semangat).
- [x] **Baca Konteks Pasal Penuh (Modal/Drawer)** *(Sudah masuk scope v1.3)*
  - Memanfaatkan dataset 66 kitab lokal (`lib/pl` dan `lib/pb`) untuk membuka konteks 1 pasal penuh tanpa memanggil API Gemini lagi.

---

## 3. Keandalan Arsitektur Serverless (Vercel)
*In-memory cache* dan *rate limiter* bawaan akan ter-reset saat terjadi *cold start* atau perpindahan *instance* di Vercel:

- [ ] **Migrasi Cache & Rate Limit ke Upstash Redis**
  - Gunakan layanan gratis **Upstash Redis** (`@upstash/ratelimit` dan `@upstash/redis`). Ini membuat cache 12 jam dan batas 20 request/menit berlaku secara global di semua *instance* serverless, sehingga kuota API Gemini jauh lebih hemat.
- [ ] **Semantic / Keyword Caching Sederhana**
  - Selain mengandalkan kecocokan persis (hash SHA-256), petakan kata kunci umum (misal: *"cemas masa depan"*, *"takut gagal"*) ke hasil yang sudah di-cache agar respons terasa instan (di bawah 1 detik).

---

## 4. Urutan Prioritas Eksekusi yang Disarankan
1. **Baca Konteks Pasal Penuh** *(v1.3)* — Nol biaya token tambahan, memanfaatkan aset lokal yang sudah ada.
2. **Bookmark Lokal + Ekspor/Impor JSON** — Meningkatkan retensi harian tanpa server.
3. **Generate Gambar Ayat (Share Card)** — Mendorong pertumbuhan organik via media sosial.
4. **Upstash Redis** — Memperkuat stabilitas dan efisiensi kuota API saat trafik mulai naik.
