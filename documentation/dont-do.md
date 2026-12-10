hindari: 

**1. Dari Sisi Teknis (Membuat Aplikasi Sering Mati & Lambat)**

- **Hardcode atau bocorkan API Key:** Taruh API key di kode *frontend* atau lupa pasang *rate limiter*, sehingga begitu link dibagikan ke grup gereja, kuota langsung habis dibombardir *spam* dan aplikasi menampilkan layar putih/*error 500* selamanya.
- **Biarkan *cold start* dan *loading* tanpa indikator:** Jangan pasang *loading spinner* atau *skeleton* saat menunggu respons Gemini API. Saat pengguna klik tombol dan tidak terjadi apa-apa selama 4 detik, mereka akan mengira aplikasinya rusak dan langsung menutup tab.
- **Tampilan hancur di HP (*Desktop-only*):** Desain UI hanya untuk layar laptop. Karena 95% anak muda membuka link dari grup WhatsApp lewat HP, teks yang terpotong atau tombol yang susah diklik akan langsung membuat mereka *ilfeel*.

**2. Dari Sisi Konten AI (Membuat Pengguna Merasa Dihakimi)**

- **Setel *System Prompt* menjadi kaku dan menghakimi:** Instruksikan AI menjawab seperti dosen teologi abad ke-18 atau polisi moral. Ketika anak *youth* curhat *"lagi malas berdoa dan capek kerja"*, AI membalas dengan kalimat menghakimi tentang kemalasan rohani. Mereka tidak akan pernah membukanya untuk kedua kali.
- **Biarkan AI mengarang ayat (*Hallucination*):** Tidak memberi instruksi ketat untuk memakai terjemahan TB yang akurat, sehingga saat mereka cek di aplikasi Alkitab asli, bunyi ayatnya berbeda atau pasalnya tidak ada. Kepercayaan langsung hilang seketika.

**3. Dari Sisi Distribusi & Penggunaan (Membuat Orang Malas Mencoba)**

- **Wajibkan Login & Isi Biodata Panjang di Awal:** Sebelum bisa mengetik satu kata pun, paksa mereka verifikasi email, buat *password* rumit, dan isi asal komsel. Mereka akan langsung menutup halaman dalam 3 detik.
- **Halaman awal kosong melompong tanpa *Quick Prompts*:** Berikan kotak input kosong tanpa contoh pertanyaan. Pengguna baru akan bingung harus mengetik apa, lalu keluar tanpa sempat mencoba.
- **Bagikan link mentah tanpa konteks:** Lempar URL Vercel (`versemate-xyz.vercel.app`) ke grup WhatsApp tanpa penjelasan singkat atau contoh tangkapan layar hasilnya. Orang akan mengira itu link *phishing* atau spam.