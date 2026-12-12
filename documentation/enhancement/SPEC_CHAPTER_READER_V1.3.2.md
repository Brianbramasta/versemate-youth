# Addendum Spec: Navigasi Maju-Mundur Antar Pasal (v1.3.1)

## 1. Tujuan & Ruang Lingkup
Menambahkan tombol **Pasal Sebelumnya** dan **Pasal Selanjutnya** di dalam `components/chapter-modal.tsx` agar pengguna dapat membaca lanjutan konteks pasal dalam kitab yang sama tanpa perlu menutup modal.

* **In-Scope:** Berpindah pasal berurutan dalam **satu kitab yang sama** (contoh: Galatia 5 ↔ Galatia 6).
* **Out-of-Scope:** Lintas kitab (contoh: Galatia 6 → Efesus 1) agar komponen tetap sederhana dan fokus.

---

## 2. Perubahan Kontrak API (`GET /api/chapter`)

Endpoint `app/api/chapter/route.ts` tetap dipertahankan (`GET /api/chapter?book=<slug>&chapter=<nomor>`), dengan menambahkan field `totalChapters` pada payload respons:

* **Updated Response (`200 OK`):**
```json
{
  "bookSlug": "galatia",
  "bookName": "Galatia",
  "chapter": 5,
  "totalChapters": 6,
  "verses": [
    {
      "verse": 1,
      "text": "Supaya kita sungguh-sungguh merdeka, Kristus telah memerdekakan kita..."
    }
  ]
}
```

---

## 3. Rencana Perubahan Per File

### 1. `lib/verse-types.ts`
Tambahkan properti `totalChapters` pada tipe data respons pasal (misal `ChapterData` atau `ChapterResponse`):

```typescript
export interface ChapterResponse {
  bookSlug: string;
  bookName: string;
  chapter: number;
  totalChapters: number; // Tambahan baru untuk batas tombol navigasi
  verses: {
    verse: number;
    text: string;
  }[];
}
```

### 2. `lib/bible-data.ts`
Di dalam fungsi `readBibleChapter(bookSlug, chapter)`:
1. Hitung jumlah total pasal dari objek/array kitab JSON yang sudah dibaca (misal `totalChapters = Object.keys(bookData).length` atau `bookData.chapters.length`, menyesuaikan struktur JSON di `lib/pl` dan `lib/pb`).
2. Kembalikan `totalChapters` bersama `bookName`, `chapter`, dan `verses`.

*(Catatan: `app/api/chapter/route.ts` otomatis meneruskan properti baru ini tanpa perlu perubahan logika validasi).*

### 3. `components/chapter-modal.tsx`
1. **State Navigasi Internal:**
   * Simpan `activeChapter` di state lokal modal (nilai awal diambil dari prop `selectedChapter.chapter`), lalu sinkronkan via `useEffect` jika prop `selectedChapter` dari `app/page.tsx` berubah.
   * Simpan `activeHighlights` di state lokal modal (nilai awal dari `selectedChapter.highlightVerses`).
2. **Fungsi Pindah Pasal (`handleNavigateChapter(targetChapter: number)`):**
   * Abaikan jika `targetChapter < 1` atau `targetChapter > data.totalChapters`.
   * Kosongkan sorotan ayat (`setActiveHighlights([])`) karena ayat hasil pencarian AI berada di pasal awal.
   * Ubah `setActiveChapter(targetChapter)` untuk memicu *fetch* ulang ke `/api/chapter?book=${bookSlug}&chapter=${targetChapter}`.
   * Reset posisi *scroll* konten modal ke paling atas (`scrollRef.current.scrollTop = 0`).
3. **UI Footer Navigasi:**
   * **Tombol Kiri (`← Sebelumnya`):** `disabled={activeChapter <= 1 || isLoading}`
   * **Indikator Tengah:** `Pasal {activeChapter} / {data?.totalChapters ?? '-'}`
   * **Tombol Kanan (`Selanjutnya →`):** `disabled={!data || activeChapter >= data.totalChapters || isLoading}`

---

## 4. Checklist Verifikasi
- [ ] Membuka **Pasal 1** (misal `Kejadian 1`) menonaktifkan tombol **Sebelumnya**.
- [ ] Membuka **Pasal Terakhir** (misal `Galatia 6` dari `6`) menonaktifkan tombol **Selanjutnya**.
- [ ] Berpindah dari pasal awal (`Filipi 4:6`) ke `Filipi 3` menghapus highlight ayat 6 dan mengembalikan scroll ke ayat 1.
- [ ] Membuka ulang modal dari kartu ayat lain tetap me-reset pasal dan highlight sesuai kartu yang baru diklik.
- [ ] Lolos `npm run lint` dan `npm run build` tanpa error TypeScript.

## Status Implementasi

- [x] Respons pasal menyertakan `bookSlug`, `bookName`, `chapter`, `totalChapters`, dan `verses`.
- [x] Modal menyimpan pasal aktif dan highlight aktif secara terpisah dari target kartu awal.
- [x] Footer navigasi menonaktifkan batas pasal dan selama loading.
- [x] Navigasi pasal mengosongkan highlight dan mengembalikan scroll ke atas.
- [x] Perubahan target kartu dari halaman induk mereset modal melalui sinkronisasi state.
