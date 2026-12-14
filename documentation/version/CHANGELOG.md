# Changelog Implementasi VerseMate Youth

Dokumen ini merangkum perubahan nyata yang telah diimplementasikan pada sistem dibandingkan dengan `documentation/prd.md` versi 1.0. Status teknis diambil dari kode saat ini pada Desember 2026.

## Versi Produk 1.1 - Retensi & Pengalaman Pengguna

### Perubahan pada Frontend

- Menambahkan riwayat pencarian maksimal 5 item di `localStorage` dengan key `versemate_search_history`.
- Menampilkan riwayat melalui ikon jam kecil di pojok atas, bukan sebagai panel terbuka permanen di halaman utama.
- Memuat kembali kueri dan hasil ayat saat pengguna memilih item riwayat.
- Menghapus duplikat riwayat berdasarkan teks kueri dan menyimpan pencarian terbaru paling atas.
- Menambahkan 18 quick prompt yang dikelompokkan ke dalam kategori karier, relasi, mental, dan iman.
- Menyediakan 4 quick prompt personalisasi:
  - Maksimal 2 prompt dipilih dari kategori yang paling sesuai dengan riwayat pengguna.
  - Sisa slot diisi dari kategori lain secara deterministik berdasarkan tanggal dan seed perubahan manual.
- Menambahkan tombol acak prompt tanpa mengirim permintaan pencarian.
- Menambahkan anti-double-submit menggunakan `requestInProgress` agar tombol pencarian tidak dipanggil berulang kali.
- Mengubah batas input pengguna dari 300 karakter pada PRD menjadi 250 karakter pada implementasi, disertai penghitung karakter dan validasi UI/server.
- Menyediakan tombol salin yang memformat referensi, teks ayat, konteks, dan ilustrasi untuk dibagikan.

### Perubahan pada Backend

- Menaikkan pembatasan permintaan per IP dari 10 menjadi 20 permintaan per 60 detik.
- Melanjutkan validasi JSON, API key, kueri kosong, dan panjang kueri di Route Handler.
- Membuat respons error yang dapat ditampilkan langsung oleh UI dalam bahasa Indonesia.

### Dampak

- Pengguna baru memiliki contoh pertanyaan untuk memulai pencarian.
- Pengguna lama mendapatkan saran yang lebih relevan dengan riwayat pencarian lokal.
- Penggunaan aplikasi bersama pada satu jaringan Wi-Fi lebih tahan terhadap error 429.
- Riwayat dan preferensi pencarian tetap bersifat perangkat lokal dan tidak memerlukan login atau database.

## Versi Produk 1.2 - Stabilitas AI, Akurasi Ayat, dan Efisiensi

### Dataset ayat lokal

- Mengganti alur scraping teks ayat dari situs eksternal dengan pembacaan data Alkitab lokal.
- Menyimpan seluruh 66 kitab dalam dataset JSON pada `lib/pl` dan `lib/pb`.
- Membaca teks ayat melalui `node:fs/promises` di server dan mendukung ayat tunggal serta rentang ayat.
- Membatasi slug kitab ke daftar kitab yang didukung agar Gemini tidak dapat memilih file di luar dataset.
- Menolak pasal, rentang ayat, struktur JSON, atau ayat yang tidak ditemukan daripada mengirim teks ayat buatan.
- Memperbaiki keandalan serverless/Vercel karena pencarian teks ayat tidak lagi bergantung pada request HTTP lintas-server atau timeout situs eksternal.

### Konfigurasi Gemini

- Menggunakan model utama `gemini-3.5-flash-lite`.
- Menambah sequential fallback ke `gemini-2.5-flash` dan `gemini-2.5-flash-lite` saat model sebelumnya mengembalikan `429`, `503`, atau timeout 4.5 detik.
- Menghapus nama model spesifik dari cache key agar hasil model fallback dapat dipakai ulang.
- Mendukung API key cadangan melalui `GEMINI_FALLBACK_API_KEY`.
- Membatasi konteks dan ilustrasi masing-masing maksimal 20 kata.
- Membatasi keluaran menjadi 1024 token.
- Menggunakan `ThinkingLevel.MINIMAL` untuk mengurangi kerja berpikir yang tidak perlu.
- Tetap menghasilkan tepat tiga rekomendasi melalui structured JSON schema.

### Cache in-memory

- Menambahkan cache hasil berhasil di memori proses Node.js.
- Normalisasi kueri dengan NFKC, pemangkasan spasi, huruf kecil, dan hash SHA-256.
- Menambahkan TTL 12 jam dan batas maksimal 150 entri dengan kebijakan LRU.
- Menambahkan deduplikasi permintaan serentak untuk kueri yang sama melalui `inFlightRequests`.
- Menambahkan header dan data diagnostik:
  - `HIT`: hasil dari cache.
  - `MISS`: hasil baru yang diproses Gemini.
  - `COALESCED`: permintaan bergabung dengan pemrosesan kueri identik yang masih berjalan.
- Cache tidak disimpan ke Redis/database; datanya hanya hidup pada proses/instance server yang sama.

### UI dan state

- Memecah halaman utama menjadi komponen header, formulir pencarian, status pencarian, dan kartu hasil.
- Menambahkan skeleton/loading saat pencarian diproses.
- Menambahkan tampilan error ramah beserta tombol coba lagi.
- Memastikan hasil hanya ditampilkan apabila respons berisi tepat tiga ayat.
- Menjaga API key Gemini tetap berada di server dan tidak dikirim ke browser.

## Versi Produk 1.3 - Pembaca Pasal Penuh

### Perubahan pada API

- Menambahkan `GET /api/chapter` untuk membaca satu pasal lengkap dari dataset JSON lokal.
- Mendukung slug dengan pemisah spasi atau tanda hubung dan menggambarkannya ke slug dataset yang valid.
- Menolak slug, nomor pasal, dan pasal yang tidak ditemukan dengan respons `400` atau `404`.
- Menambahkan header `Cache-Control: public, max-age=86400, s-maxage=86400` pada respons sukses.

### Perubahan pada respons pencarian

- Menambahkan metadata terstruktur `bookSlug`, `chapter`, dan `highlightVerses` pada setiap hasil ayat.
- Mendukung rentang ayat berurutan untuk highlight pasal.
- Memigrasikan riwayat pencarian lama di `localStorage` dengan parsing referensi sebagai fallback.

### Perubahan pada UI

- Menambahkan tombol `Baca Pasal` di samping tombol `Salin`.
- Menambahkan drawer/modal pasal responsif dengan loading skeleton, error, retry, dan tombol tutup.
- Menyorot seluruh ayat dalam rentang hasil dan melakukan auto-scroll ke ayat pertama yang relevan.

### Pemeliharaan kode

- Memindahkan daftar whitelist kitab ke `lib/bible-books.ts`.
- Memindahkan pembacaan dataset lokal ke `lib/bible-data.ts`.
- Memindahkan parser referensi ke `lib/bible-reference.ts`.
- Memecahkan route pencarian agar tidak lagi mengulang daftar 66 kitab dan logika pembacaan file.

## Versi Produk 1.3.1 - Navigasi Antar Pasal

### Perubahan pada API

- Respons `GET /api/chapter` sekarang menyertakan `bookSlug`, `bookName`, `chapter`, dan `totalChapters`.
- Jumlah pasal dihitung dari key numerik pada objek `chapters` dataset JSON.

### Perubahan pada modal

- Menambahkan tombol **Sebelumnya** dan **Selanjutnya** di footer modal.
- Menonaktifkan tombol berdasarkan batas pasal pertama dan pasal terakhir.
- Menyimpan pasal aktif dan highlight aktif secara internal pada modal.
- Mengosongkan highlight saat berpindah pasal.
- Mengembalikan posisi scroll konten ke atas saat berpindah pasal.
- Mereset pasal aktif dan highlight jika kartu ayat lain membuka modal.

## Perbandingan Kebutuhan PRD

| Area PRD 1.0 | Kondisi Implementasi Saat Ini |
|---|---|
| Satu textarea maksimal 300 karakter | Terimplementasi, tetapi maksimal saat ini adalah 250 karakter |
| 3–4 quick prompt | Terimplementasi, empat prompt personalisasi |
| AI terstruktur menghasilkan 3 ayat | Terimplementasi dengan `responseSchema` |
| Referensi, teks, konteks, ilustrasi | Terimplementasi |
| Tombol salin | Terimplementasi |
| Loading dan error state | Terimplementasi |
| API key tidak terekspos | Terimplementasi melalui Route Handler |
| Rate limit maksimal 10 permintaan/menit per IP | Telah ditingkatkan menjadi 20 permintaan/menit per IP |
| Responsif mobile-first | Terimplementasi melalui layout Tailwind mobile-first |
| Tanpa login/database/riwayat server | Tetap dipatuhi; riwayat memakai `localStorage` |

## Batasan yang Perlu Dipahami

- Rate limit dan cache berada di memori proses. Pada deployment serverless, kedua mekanisme dapat berbeda antar-instance dan tidak menjamin pembatasan kuota global.
- Cache hanya mengurangi pemanggilan Gemini untuk kueri yang sama atau berulang pada instance yang sama.
- Cold start, restart server, atau perpindahan instance dapat mengosongkan cache.
- Implementasi saat ini belum memerlukan atau menyimpan database.
- Keakuratan teks ayat bergantung pada kelengkapan dan ketepatan file JSON lokal.
- Dokumentasi versi produk ini menggambarkan implementasi yang sudah ada; versi pada `package.json` tetap berada pada `0.1.0` dan belum dinaikkan otomatis.

## Verifikasi yang Disarankan

1. Jalankan `npm run lint` untuk memastikan kualitas kode.
2. Jalankan `npm run build` untuk memastikan Next.js dan TypeScript dapat dibangun.
3. Uji kueri baru dan pastikan respons pertama memiliki status `X-Cache: MISS`.
4. Ulangi kueri yang sama dan pastikan respons menjadi `HIT`.
5. Kirim beberapa kueri identik secara bersamaan dan verifikasi satu pemanggilan Gemini dengan respons `COALESCED`.
6. Uji riwayat lokal pada perangkat yang sama, refresh halaman, dan pastikan maksimal lima item tersimpan.
7. Uji tombol refresh prompt, quick prompt, salin hasil, loading, dan retry error pada layar mobile.
