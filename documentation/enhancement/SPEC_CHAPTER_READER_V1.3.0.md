# Engineering Spec: Fitur Baca Konteks Pasal Penuh (v1.3)

## Status Implementasi

Spesifikasi ini telah diimplementasikan pada versi kode saat ini.

- Metadata `bookSlug`, `chapter`, dan `highlightVerses` ditambahkan pada respons pencarian.
- Endpoint `GET /api/chapter` tersedia dan membaca dataset JSON lokal.
- Komponen `ChapterModal` menampilkan bottom sheet pada mobile dan modal terpusat pada desktop.
- Tombol kartu hasil membaca pasal penuh dan menyorot rentang ayat yang relevan.
- Cache HTTP statis ditambahkan pada respons pasal.

## 1. Latar Belakang & Tujuan
Pada versi 1.2, VerseMate Youth sudah memiliki seluruh dataset 66 kitab secara lokal di direktori `lib/pl` dan `lib/pb`. Namun, pengguna baru melihat potongan 1–2 ayat terisolasi di kartu hasil pencarian.

Fitur ini memungkinkan pengguna membaca **keseluruhan satu pasal penuh** langsung dari kartu hasil pencarian untuk memahami konteks utuh ayat tersebut tanpa memicu panggilan ke Gemini API (nol biaya token tambahan).

---

## 2. Arsitektur & Alur Data

```text
[Kartu Hasil Ayat] 
   │ (Klik tombol "Baca Pasal")
   ▼
[Client State: selectedChapter] 
   │ (Fetch GET /api/chapter?book=galatia&chapter=6)
   ▼
[Backend Route Handler] 
   │ (Validasi slug kitab & nomor pasal -> Baca file JSON di lib/pl atau lib/pb)
   ▼
[ChapterDrawer / Modal UI] 
   └─► Menampilkan seluruh ayat dalam pasal + highlight otomatis pada ayat utama
```

---

## 3. Kontrak API Baru

### Endpoint: `GET /api/chapter`
Mengambil seluruh isi ayat dari satu pasal tertentu berdasarkan dataset lokal.

* **Query Parameters:**
  * `book` (`string`, wajib): Slug kitab yang valid (contoh: `galatia`, `mazmur`, `1-korintus`).
  * `chapter` (`number`, wajib): Nomor pasal (bilangan bulat positif).

* **Success Response (`200 OK`):**
```json
{
  "bookName": "Galatia",
  "chapter": 6,
  "verses": [
    {
      "verse": 1,
      "text": "Saudara-saudara, kalaupun seorang kedapatan melakukan suatu pelanggaran..."
    },
    {
      "verse": 2,
      "text": "Bertolong-tolonganlah menanggung bebanmu! Demikianlah kamu memenuhi hukum Kristus."
    }
  ]
}
```

* **Error Response (`400 Bad Request` / `404 Not Found`):**
```json
{
  "error": "Pasal tidak ditemukan atau nama kitab tidak valid."
}
```

---

## 4. Rencana Pengerjaan (Langkah demi Langkah)

### Tahap 1: Penyesuaian Skema Output / Parser Ayat
Agar frontend tidak perlu melakukan *regex parsing* manual yang rawan salah pada string seperti `"1 Korintus 13:4-7"`, pastikan objek ayat menyertakan metadata terstruktur (atau gunakan fungsi parser helper):

```typescript
export interface VerseResult {
  reference: string;             // "Galatia 6:9"
  bookSlug: string;              // "galatia"
  chapter: number;               // 6
  highlightVerses: number[];     // [9] atau [4, 5, 6, 7] untuk rentang ayat
  text: string;
  context_summary: string;
  practical_illustration: string;
}
```

### Tahap 2: Backend Route Handler (`app/api/chapter/route.ts`)
1. **Validasi Whitelist Kitab:** Gunakan daftar *slug* kitab yang sama dengan yang sudah ada di v1.2 untuk mencegah *Path Traversal Attack* saat membaca file via `node:fs/promises`.
2. **Pembacaan Dataset Lokal:** Baca file JSON dari direktori `lib/pl` (Perjanjian Lama) atau `lib/pb` (Perjanjian Baru) sesuai slug kitab.
3. **Cache Header HTTP:** Tambahkan header `Cache-Control: public, max-age=86400, s-maxage=86400` pada respons `200 OK`. Karena teks Alkitab bersifat statis, CDN Vercel akan langsung menyimpannya di *edge* sehingga permintaan berikutnya tidak membangunkan serverless function.

### Tahap 3: Komponen UI (`components/ChapterModal.tsx`)
1. **Desain Responsif (Mobile-First):**
   * Gunakan tampilan *Bottom Sheet / Drawer* di layar mobile agar nyaman digulir dengan satu tangan.
   * Gunakan tampilan *Centered Modal* di layar desktop.
2. **Fitur Auto-Scroll & Highlight:**
   * Beri latar belakang lembut (misalnya `bg-amber-100/70` atau `bg-primary/10`) pada nomor ayat yang termasuk dalam `highlightVerses`.
   * Gunakan `useRef` + `element.scrollIntoView({ behavior: 'smooth', block: 'center' })` agar posisi baca otomatis melompat tepat ke ayat yang sedang dibahas.
3. **Loading & Error State:**
   * Tampilkan *skeleton* baris teks saat API sedang mengambil data pasal.
   * Tampilkan tombol **"Tutup"** atau **"Coba Lagi"** jika terjadi kesalahan jaringan.

### Tahap 4: Integrasi ke Kartu Hasil (`components/ResultCard.tsx`)
1. Tambahkan tombol sekunder di samping tombol **"Salin"** bertuliskan **"Baca Pasal [Nomor]"** (contoh: *"Baca Pasal 6"*).
2. Saat diklik, simpan data target (`bookSlug`, `chapter`, `highlightVerses`) ke state induk untuk membuka `ChapterModal`.

---

## 5. Checklist Verifikasi (Acceptance Criteria)
- [ ] Klik tombol **"Baca Pasal"** pada kartu ayat tunggal (misal `Yohanes 3:16`) membuka pasal 3 dan menyorot ayat 16.
- [ ] Klik tombol **"Baca Pasal"** pada kartu rentang ayat (misal `Filipi 4:6-7`) menyorot ayat 6 dan 7 sekaligus.
- [ ] Kitab dengan awalan angka (seperti `1 Korintus`, `2 Timotius`) dapat terbaca tanpa error slug.
- [ ] Membuka pasal yang sama dua kali tidak lagi memicu loading lama karena terbantu *HTTP Cache*.
- [ ] Request manual ke `/api/chapter?book=../../etc/passwd` ditolak dengan status `400 Bad Request`.
- [ ] Lolos pengecekan `npm run lint` dan `npm run build` tanpa error TypeScript.

## Checklist Hasil Implementasi

- [x] Metadata referensi terstruktur tersedia pada respons pencarian.
- [x] Endpoint pasal lokal tersedia dengan validasi whitelist.
- [x] Modal pasal responsif, loading, error, retry, dan auto-scroll tersedia.
- [x] Kartu hasil terintegrasi dengan target pasal tunggal dan rentang ayat.
- [x] Cache `Cache-Control` ditambahkan pada respons sukses.
- [ ] Verifikasi manual browser dan build otomatis perlu dijalankan sebelum release.
