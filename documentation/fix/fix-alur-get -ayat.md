# Alur pengambilan teks ayat TB

## URL sumber

Gunakan halaman versi Terjemahan Baru (TB) di alkitab.mobi:

`https://alkitab.mobi/tb/{book_abbr}/{chapter}/{verse}/`

Contoh:

- `https://alkitab.mobi/tb/Yes/43/19/`
- `https://alkitab.mobi/tb/Flp/4/6/`

`book_abbr` menggunakan singkatan kitab SABDA, misalnya `Yes`, `Mzm`, `Flp`, dan `Yoh`.

## Parsing respons

Halaman mengembalikan HTML, bukan JSON. Pilih elemen `<p>` yang memiliki elemen `.reftext` dengan label `TB:`, hapus label tersebut, lalu ambil teks paragrafnya. Jangan mengambil paragraf pertama secara umum karena halaman membandingkan banyak terjemahan.

Gunakan parser HTML (Cheerio), bukan regex atas seluruh HTML. Jika halaman gagal diakses atau teks TB tidak ditemukan, anggap pencarian gagal.

## Alur endpoint

1. Minta Gemini memilih tepat tiga **ayat tunggal** dan mengembalikan singkatan kitab, nomor pasal, nomor ayat, konteks, serta ilustrasi. Gemini tidak mengembalikan teks ayat.
2. Validasi singkatan kitab dan nomor pasal/ayat di server.
3. Ambil teks TB untuk ketiga referensi secara paralel dengan `Promise.all` dan timeout 3 detik.
4. Bentuk referensi tampilannya dari data yang sudah divalidasi dan isi `text` hanya dari hasil alkitab.mobi.
5. Jika satu fetch atau parsing gagal, kembalikan error untuk keseluruhan pencarian. Jangan gunakan teks buatan Gemini sebagai fallback.

Jangan meminta rentang ayat dari halaman ini: pengujian pada 10 Desember 2026 menunjukkan URL `Flp/4/6-7/` mengembalikan teks yang tidak sesuai dengan ayat 6-7. Ambil ayat satu per satu jika dukungan rentang diperlukan nanti.

Struktur HTML dan ketersediaan sumber eksternal dapat berubah; verifikasi ulang sebelum mengandalkan perilaku ini di produksi.
