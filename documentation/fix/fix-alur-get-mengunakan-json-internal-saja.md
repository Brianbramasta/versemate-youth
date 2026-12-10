
Dokumentasi Penyesuaian Sumber Data Ayat (Local JSON Lookup)


1. Ringkasan Perubahan

Sebelumnya, sistem mengambil teks Terjemahan Baru (TB) melalui HTTP scraping ke URL eksternal (https://alkitab.mobi/tb/...). Pendekatan tersebut menyebabkan TimeoutError pada lingkungan serverless Vercel karena kendala latensi dan pemblokiran koneksi lintas server.
Sistem kini beralih menggunakan pembacaan file JSON lokal secara langsung di sisi server (lib/pl/*.json dan lib/pb/*.json), sehingga:
• Tidak ada permintaan jaringan eksternal untuk mengambil teks ayat.
• Tidak bergantung pada timeout atau pemblokiran IP dari layanan sumber ayat.
• Teks ayat tidak dihasilkan atau ditulis ulang oleh Gemini; akurasinya tetap bergantung pada ketepatan dataset lokal.

2. Endpoint Aplikasi & Kontrak Data


Endpoint Internal

• URL Endpoint: POST /api/search-verse
• Lokasi Kode: app/api/search-verse/route.ts
• Sumber Data Lokal: lib/{testament}/{book_slug}.json

Struktur File Dataset Lokal (lib/)

Setiap kitab disimpan dalam file JSON terpisah di dalam folder lib/pl (Perjanjian Lama) atau lib/pb (Perjanjian Baru) dengan struktur berikut:
json
{
  "book": "1_korintus",
  "chapters": {
    "1": [
      {
        "verse": 1,
        "text": "Dari Paulus, yang oleh kehendak Allah dipanggil menjadi rasul Kristus Yesus..."
      }
    ]
  }
}
Gunakan kode dengan hati-hati.

3. Alur Kerja & Cara Pakai di Backend

1. Input Pengguna: Frontend mengirim keluhan/pergumulan ke POST /api/search-verse dengan body { "query": "..." }.
2. Pencocokan Referensi oleh AI (Gemini):
Gemini mengembalikan 3 rekomendasi ayat dalam format JSON terstruktur yang memuat metadata lokasi file:
	• testament: "pl" atau "pb"
	• book_slug: Nama file kitab tanpa ekstensi (contoh: "1_korintus", "yesaya", "mazmur")
	• chapter: Nomor pasal (integer)
	• verse: Nomor ayat tunggal ("19") atau rentang ayat ("6-7")
3. Lookup File Lokal (getLocalBibleVerse):
Server memvalidasi `book_slug` terhadap daftar kitab yang diizinkan, menentukan testament dari daftar tersebut, lalu membaca `lib/{testament}/{book_slug}.json` menggunakan modul filesystem Node.js. Teks diambil dari pasal dan ayat yang diminta. Rentang seperti `"6-7"` diambil ayat demi ayat dan digabungkan.
4. Penanganan Data Tidak Tersedia:
Jika kitab, pasal, atau ayat tidak ditemukan atau data JSON tidak valid, endpoint mengembalikan error. Jangan memakai `fallback_text` dari Gemini karena kutipan tersebut tidak dijamin sama dengan dataset lokal.

4. Checklist Deployment (Wajib Dicek)

Agar sistem berjalan lancar di lingkungan produksi (Vercel):
1. Pastikan .gitignore tidak memblokir folder lib/: Jika terdapat baris lib/ di dalam .gitignore, hapus baris tersebut agar seluruh file JSON Alkitab ikut ter-push ke repositori GitHub.
2. Pastikan file JSON ikut disertakan pada output route serverless; konfigurasi Next.js memakai `outputFileTracingIncludes` untuk `/api/search-verse`.
3. Environment Variable: Pastikan GEMINI_API_KEY tetap terpasang di menu Settings > Environment Variables pada dashboard Vercel.
