---
tags:
  - prd
  - project/versemate-youth
  - mvp
version: "1.0"
status: draft
---

# Product Requirement Document (PRD)

**Nama Produk:** VerseMate Youth (Pencari Ayat & Ilustrasi Sehari-hari)  
**Versi:** 1.0 (Minimum Viable Product)  
**Tech Stack:** Next.js (App Router), TypeScript, Tailwind CSS, Gemini API (`@google/genai`), Vercel

---

## 1. Latar Belakang & Masalah

Anak muda (*youth*) sering mengalami pergumulan sehari-hari (*overthinking* masa depan, tekanan kuliah/kerja, masalah pertemanan) dan ingin mencari sudut pandang Alkitab. Namun, aplikasi Alkitab konvensional hanya mendukung pencarian berbasis kata kunci persis (*exact match*), sementara renungan umum sering kali memakai bahasa teologis yang kaku dan terasa menggurui.

## 2. Tujuan Produk (Goals)

- Membantu anak muda menemukan 3 ayat Alkitab yang relevan berdasarkan cerita/pergumulan dalam bahasa sehari-hari dalam waktu di bawah 5 detik.
- Menyajikan konteks singkat dan ilustrasi praktis yang *relatable* dengan kehidupan mahasiswa atau pekerja muda.
- Menjadi proyek portofolio integrasi AI *end-to-end* yang ringan, aman, dan siap pakai tanpa kompleksitas infrastruktur.

## 3. Target Pengguna

- Anggota komunitas *youth* gereja (usia 17–28 tahun) yang membutuhkan penguatan cepat atau bahan diskusi ringan.
- Pemimpin kelompok kecil (*komsel*) yang mencari ilustrasi praktis untuk menghidupkan suasana diskusi.

## 4. Ruang Lingkup Fitur (Scope)

### 4.1. In-Scope (Wajib Ada di MVP)

1. **Input Pergumulan (Prompt Input):**
   - Satu kolom `textarea` untuk mengetik situasi/perasaan (maksimal 300 karakter).
   - 3–4 tombol *chip* contoh pertanyaan cepat (*quick prompts*) agar pengguna baru bisa langsung mencoba dengan sekali klik (contoh: *"Lagi insecure lihat pencapaian teman"*).
2. **Pemrosesan AI Terstruktur (Backend Route Handler):**
   - Endpoint `POST /api/search-verse` yang meneruskan input ke LLM dengan *System Instruction* khusus (hangat, empatik, tidak menghakimi).
   - Memaksa output dalam format JSON (*Structured Outputs*) berisi 3 rekomendasi ayat.
3. **Tampilan Kartu Hasil (Result Cards):**
   - Menampilkan 3 kartu ayat. Setiap kartu memuat: Referensi Ayat, Teks Ayat (Terjemahan Baru), Ringkasan Konteks, dan Ilustrasi Praktis.
   - Tombol **"Salin"** (*Copy to Clipboard*) di setiap kartu untuk memudahkan *share* ke grup WhatsApp.
4. **Manajemen State & Keamanan Dasar:**
   - *Loading state* (skeleton/spinner) saat AI memproses jawaban.
   - *Error state* yang ramah jika koneksi gagal atau kuota habis.
   - *Rate limiting* sederhana berdasarkan IP (maksimal 10 permintaan/menit) untuk melindungi API Key.

### 4.2. Out-of-Scope (Dilarang Dikerjakan di Fase Ini)

- Sistem Login / Registrasi pengguna.
- Database (PostgreSQL/MongoDB) atau penyimpanan riwayat pencarian.
- Fitur *chat* berkelanjutan (*multi-turn conversation*).
- Fitur komunitas, komentar, atau *upvote* ayat.

## 5. Kontrak API (API Contract)

**Endpoint:** `POST /api/search-verse`

**Request Body:**

```json
{
  "query": "Lagi capek banget sama kerjaan dan ngerasa jalan di tempat"
}
```

**Success Response (`200 OK`):**

```json
{
  "verses": [
    {
      "reference": "Galatia 6:9",
      "text": "Janganlah kita jemu-jemu berbuat baik, karena apabila sudah datang waktunya, kita akan menuai, jika kita tidak menjadi lemah.",
      "context_summary": "Paulus mengingatkan jemaat agar tidak menyerah melakukan hal benar meskipun hasilnya belum terlihat secara instan.",
      "practical_illustration": "Seperti orang yang baru mulai nge-gym; di minggu kedua otot terasa pegal dan belum terlihat perubahan di cermin, tapi proses pembentukan tetap berjalan di dalam."
    }
  ]
}
```

**Error Response (`400 Bad Request` / `429 Too Many Requests` / `500 Server Error`):**

```json
{
  "error": "Pesan error yang jelas untuk ditampilkan di UI"
}
```

## 6. Kriteria Keberhasilan (Acceptance Criteria)

- Pengguna dapat memasukkan teks dan menerima 3 kartu ayat terstruktur dengan akurat.
- API Key tidak pernah terekspos di sisi *client* (*browser*).
- Tampilan responsif dan nyaman dibaca melalui layar ponsel (*mobile-first*).
- Aplikasi berhasil di-*deploy* ke Vercel dan dapat diakses melalui URL publik.
