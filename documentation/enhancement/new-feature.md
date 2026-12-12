Dokumentasi Iterasi Produk: VerseMate Youth (v1.1)

Tujuan: Meningkatkan retensi pengguna (retention rate) setelah fase validasi MVP agar halaman depan selalu terasa segar, relevan dengan pergumulan pengguna, dan tahan saat diakses serentak lewat satu jaringan Wi-Fi komsel tanpa menambah biaya infrastruktur database.

1. Ringkasan Perubahan (Overview)


Area	Kondisi Sebelumnya (v1.0)	Perbaikan (v1.1)	Dampak yang Diharapkan
Quick Prompts	Statis (4 tombol yang sama terus-menerus).	Hybrid: 2 personalisasi berbasis riwayat localStorage + 2 rotasi harian.	Halaman depan terasa relevan & segar tanpa mengorbankan cache hit backend.
Riwayat Pencarian	Tidak ada penyimpanan (stateless).	Menyimpan 5 pencarian terakhir di localStorage (client-side).	Memudahkan pengguna melihat atau mengulang topik sebelumnya tanpa login/database.
Rate Limiting	Maksimal 10 request / menit per IP.	Dinaikkan menjadi 20–25 request / menit per IP.	Mencegah error 429 Too Many Requests saat dipakai bareng-bareng lewat satu Wi-Fi gereja/kafe.


2. Detail Perubahan Frontend


A. Penyimpanan Riwayat (localStorage)

• Key Penyimpanan: versemate_search_history
• Aturan Penyimpanan: Setiap kali pengguna sukses melakukan pencarian ayat, simpan teks pencarian ke array di localStorage dengan batas maksimal 5 item terbaru (hapus duplikat agar riwayat tetap ringkas).
• Keuntungan: Zero biaya server, privasi curhatan pengguna tetap aman di perangkat masing-masing, dan tidak menimbulkan friction (hambatan) login di awal.

B. Personalisasi Quick Prompts (Hybrid)

• Pool Konstanta (PROMPT_POOL): Siapkan 15–20 topik curhat anak muda yang dikelompokkan ke dalam kategori (karier, relasi, mental, iman) lengkap dengan daftar kata kunci (keywords).
• Logika Pemilihan 4 Tombol:
	1. Cocokkan kata kunci dari riwayat localStorage dengan kategori di PROMPT_POOL.
	2. Ambil maksimal 2 topik dari kategori yang paling relevan (pastikan kalimatnya belum persis sama dengan yang sudah ada di riwayat).
	3. Isi sisa slot hingga total 4 tombol menggunakan rotasi berbasis hari (daily seed) dari kategori lain agar pengguna tetap menemukan topik baru dan cache hit di backend tetap tinggi.
	4. Fallback Pengguna Baru: Jika localStorage kosong, tampilkan 4 topik dari rotasi harian standar.
• Catatan Teknis SSR / Next.js: Jalankan pembacaan localStorage di dalam useEffect (bukan saat initial render) untuk menghindari hydration mismatch error.

3. Detail Perubahan Backend (app/api/verse-search/route.ts)


A. Penyesuaian Rate Limit Komunal

• Ubah konstanta RATE_LIMIT dari 10 menjadi 20 (atau 25) requests per minute per IP.
• Alasan: Anak muda sering berkumpul di satu tempat (gereja/kafe) menggunakan satu IP publik yang sama. Menaikkan batas ini mencegah pengguna ke-11 terkena error 429 saat mengakses aplikasi bersamaan.

4. Checklist Implementasi

• Frontend: Buat konstanta PROMPT_POOL (15–20 topik berkategori dan keywords).
• Frontend: Implementasikan saveSearchHistory() saat submit pencarian berhasil.
• Frontend: Implementasikan getPersonalizedPrompts() di dalam useEffect halaman utama.
• Frontend (Opsional): Tambahkan tombol kecil refresh (↻) untuk mengacak topik jika 4 saran belum pas, serta tampilkan daftar riwayat terakhir di bawah kolom input.
• Backend: Naikkan konstanta RATE_LIMIT dari 10 ke 20 atau 25.
• Testing: Uji skenario pengguna baru (localStorage kosong) dan pengguna lama (localStorage sudah berisi riwayat pencarian).


note: untuk fitur history pastikan taruh atau di sembunyikan di balik satu ikon jam (history icon) kecil di pojok atas, jangan pernah dipajang terbuka di layar utama.