# Optimasi Penggunaan Gemini API dengan In-Memory Cache

## Tujuan

Mengurangi panggilan dan token Gemini untuk kueri berulang pada `POST /api/search-verse`. Cache berjalan di memori proses Node.js sehingga tidak memerlukan layanan tambahan, tetapi tidak dibagikan antar-instance serverless.

## Alur permintaan

1. Validasi dan trim kueri; kueri kosong atau lebih dari 250 karakter tetap ditolak.
2. Buat cache key dari versi prompt, model utama, dan kueri yang dinormalisasi (Unicode NFKC, huruf kecil, spasi beruntun dijadikan satu). Key disimpan sebagai SHA-256, bukan teks kueri.
3. **Cache HIT:** kembalikan hasil sukses yang belum kedaluwarsa dengan header `X-Cache: HIT`. Permintaan ini tidak memanggil Gemini dan tidak memakai jatah rate limit per-IP.
4. **Permintaan serentak:** jika kueri yang sama sedang diproses, tunggu hasil proses tersebut dan kembalikan dengan `X-Cache: COALESCED`. Hanya permintaan pertama yang memanggil Gemini.
5. **Cache MISS:** cek konfigurasi API key dan rate limit, panggil Gemini, validasi hasil, lalu ambil teks ayat dari dataset lokal. Hasil hanya disimpan setelah seluruh proses berhasil. Respons pertama diberi header `X-Cache: MISS`.

Respons JSON juga memuat `cache: true` hanya saat hasil diambil dari cache. Respons `MISS` dan `COALESCED` memuat `cache: false`. Header `X-Cache` memberi status lebih rinci untuk inspeksi di Network tab.

## Batas cache

- TTL: 12 jam sejak hasil berhasil dibuat.
- Maksimal 150 hasil; saat penuh, hasil yang paling lama tidak diakses dikeluarkan (LRU).
- Hasil yang kedaluwarsa dihapus saat key tersebut diakses lagi.
- Cache dan deduplikasi hanya berlaku di proses/instance yang sama. Cold start, restart, atau instance Vercel lain dapat mengalami MISS. TTL 12 jam bukan jaminan data bertahan selama 12 jam.
- Karena itu, cache ini paling efektif untuk pengulangan kueri pada instance yang sama. Untuk berbagi cache antar-instance, diperlukan cache eksternal seperti Redis; itu menambah infrastruktur dan tidak termasuk implementasi ini.

## Penghematan token per panggilan

Instruksi meminta konteks dan ilustrasi maksimal 20 kata masing-masing, dengan batas keluaran 800 token. Ini membatasi jawaban yang terlalu panjang, sementara schema tetap memastikan tepat tiga rekomendasi. Jika respons sering terpotong atau gagal validasi, evaluasi batas ini menggunakan log sebelum menurunkannya.

Penghematan bergantung pada jumlah kueri berulang dan masa hidup instance. Secara kasar, panggilan yang dihindari sama dengan jumlah respons `HIT` ditambah respons `COALESCED`; penghematan token mengikuti rata-rata token panggilan Gemini yang seharusnya terjadi. Cache tidak membantu kueri unik.

## Verifikasi

1. Jalankan aplikasi di lingkungan yang sama dan kirim kueri melalui fitur Quick Prompt atau endpoint `/api/search-verse`.
2. Permintaan pertama untuk kueri baru harus berheader `X-Cache: MISS`.
3. Kirim ulang kueri yang sama (variasi kapitalisasi/spasi juga cocok); respons harus berheader `X-Cache: HIT` dan tidak membuat panggilan Gemini baru.
4. Kirim beberapa request identik secara bersamaan; satu pemanggilan Gemini diharapkan, dengan request berikutnya yang bergabung menerima `X-Cache: COALESCED`.
5. Uji kueri berbeda untuk memastikan hasil tidak tertukar. Periksa penggunaan Gemini API untuk mengonfirmasi berkurangnya panggilan/token; jangan menampilkan atau mengirim API key ke browser.

Catatan: rate limit dan cache in-memory sama-sama lokal per-instance. Keduanya bukan pembatas kuota global saat aplikasi berjalan di beberapa instance serverless.
