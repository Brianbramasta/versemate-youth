# Struktur File dan Folder VerseMate Youth

Dokumen ini menjelaskan struktur source code utama dan pembagian tanggung jawab pada aplikasi versi 1.3.
Struktur mengikuti arsitektur berbasis fitur yang dijelaskan di `documentation/rule/rule.md`.

## Ringkasan Direktori

```text
versemate-youth/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── chapter/route.ts
│   │   │   └── search-verse/route.ts
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   ├── icon.png
│   │   └── page.tsx
│   ├── features/
│   │   └── bible/
│   │       ├── index.ts
│   │       ├── server.ts
│   │       ├── presentation/
│   │       │   ├── components/
│   │       │   ├── hooks/
│   │       │   └── pages/
│   │       ├── domain/
│   │       │   ├── entities/
│   │       │   ├── repositories/
│   │       │   └── usecases/
│   │       ├── di/
│   │       └── data/
│   │           ├── sources/
│   │           │   ├── bible-data.ts
│   │           │   ├── pl/
│   │           │   └── pb/
│   │           ├── dtos/
│   │           ├── mappers/
│   │           └── repositories/
│   ├── infrastructure/
│   │   ├── api/
│   │   └── database/
│   └── shared/
│       └── lib/
├── public/
└── documentation/
```

## `src/app/`

- `src/app/page.tsx`: halaman utama tipis yang memanggil public API feature `bible`.
- `src/app/layout.tsx`: metadata dan pembungkus layout aplikasi.
- `src/app/globals.css`: stylesheet global dan style khusus aplikasi.
- `src/app/api/search-verse/route.ts`: adapter HTTP tipis untuk pencarian ayat.
- `src/app/api/chapter/route.ts`: adapter HTTP tipis untuk pembaca pasal.

## `src/features/bible/presentation/components/`

- `app-header.tsx`: header dan kontrol riwayat pencarian.
- `search-form.tsx`: input kueri dan quick prompt.
- `search-status.tsx`: loading dan pesan error pencarian.
- `verse-results.tsx`: kartu hasil ayat beserta tombol Salin dan Baca Pasal.
- `chapter-modal.tsx`: drawer/modal pasal responsif, loading, retry, auto-scroll, dan highlight ayat.

## `src/features/bible/presentation/hooks/`

- `use-verse-search.ts`: mengelola kueri, hasil pencarian, cache riwayat `localStorage`, salin teks, quick prompt, loading, dan error.

## `src/shared/lib/` dan `src/features/bible/data/sources/`

- `verse-types.ts`: tipe hasil pencarian dan item riwayat.
- `verse-types.ts`: juga berisi tipe `ChapterResponse` dengan `totalChapters` untuk navigasi pasal.
- `prompt-pool.ts`: kumpulan quick prompt dan logika personalisasi.
- `bible-books.ts`: whitelist 66 kitab beserta nama tampilan dan penempatan `pl/pb`; juga normalisasi slug.
- `bible-reference.ts`: parser referensi menjadi `bookSlug`, `chapter`, dan `highlightVerses`.
- `src/features/bible/data/sources/bible-data.ts`: pembacaan dan validasi dataset JSON lokal melalui `node:fs/promises`.
- `src/features/bible/data/sources/pl/`: dataset 39 kitab Perjanjian Lama.
- `src/features/bible/data/sources/pb/`: dataset 27 kitab Perjanjian Baru.

## `documentation/`

- `prd.md`: kebutuhan produk awal.
- `route.md`: dokumentasi teknis endpoint pencarian.
- `version/CHANGELOG.md`: riwayat implementasi versi produk.
- `enhancement/SPEC_CHAPTER_READER_V1.3.md`: spesifikasi dan status fitur pembaca pasal.
- `struktur-file-dan-folder.md`: dokumen struktur source code ini.
- `fix/`: catatan dan pembatasan implementasi spesifik.

## Alur Pembaca Pasal

1. `src/features/bible/presentation/hooks/use-verse-search.ts` menerima hasil pencarian dari `/api/search-verse`.
2. Respons pencarian memiliki `reference`, `bookSlug`, `chapter`, `highlightVerses`, teks, konteks, dan ilustrasi.
3. `verse-results.tsx` menampilkan tombol **Baca Pasal** menggunakan metadata tersebut.
4. `src/app/page.tsx` menyimpan target pasal pada state `selectedChapter`.
5. `chapter-modal.tsx` memanggil `GET /api/chapter`.
6. `src/app/api/chapter/route.ts` meneruskan request ke `chapter-server.ts`.
7. `bible-data.ts` membaca file JSON yang sesuai dari `data/sources/pl` atau `data/sources/pb`.
8. Modal menampilkan seluruh ayat, menyorot rentang target, dan melakukan auto-scroll.

## Konvensi Pemeliharaan

- Tambahkan kitab baru hanya pada `src/shared/lib/bible-books.ts` dan dataset JSON yang sesuai.
- Jangan membaca file berdasarkan input bebas; selalu gunakan whitelist dan helper `bible-data`.
- Pertahankan metadata terstruktur agar komponen frontend tidak perlu parsing referensi secara manual.
- Pisahkan Route Handler tipis dari helper data dan logika lintas batas jika ukuran route bertambah.
- Dataset Alkitab bersifat lokal dan statis; jangan menambah panggilan external untuk teks ayat pada fitur pasal.
- Letakkan komponen dan logika React Hooks pada `presentation/`; UI route tidak boleh memiliki logika bisnis.
- Gunakan Axios melalui `src/infrastructure/api/apiClient.ts` dan DI client untuk panggilan HTTP.
- Gunakan TanStack Query untuk query, mutation, loading, cache, dan retry pada data async client.
