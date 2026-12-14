Berikut adalah penjelasan detail fungsi dari masing-masing folder dan file berdasarkan blueprint **Feature-Based Clean Architecture (Next.js App Router + API Routes)**, lengkap dengan contoh kode konkret menggunakan TypeScript, React, dan Next.js.

Kita akan menggunakan contoh studi kasus fitur **Verse Search (`verse-search`)**.

---

## 🚦 0. Routing Layer (`src/app/`)

Layer ini adalah **pintu gerbang HTTP dan URL** bawaan Next.js. Layer ini harus sangat tipis (*thin layer*) dan **tidak boleh berisi logika bisnis, validasi panjang, atau query database/AI langsung**.

* 📁 `src/app/page.tsx`
  * **Fungsi:** Menerima akses halaman UI dari pengguna, mengatur metadata SEO, lalu merender komponen halaman dari folder `features/`.
  * **Contoh Isi:**

```tsx
import type { Metadata } from "next";
import { VerseSearchPage } from "@/features/verse-search";

export const metadata: Metadata = {
  title: "VerseMate Youth - Temukan Ayat Alkitab",
  description: "Temukan ayat Alkitab yang relevan dengan kondisimu saat ini.",
};

export default function HomePage() {
  return <VerseSearchPage/>;
}
```

* 📁 `src/app/api/search-verse/route.ts`
  * **Fungsi:** Bertindak sebagai *Controller* API Backend. Tugasnya menerima HTTP `Request`, mengecek batas *rate limit* IP, memanggil *Server UseCase*, dan mengembalikan `NextResponse.json()`.
  * **Contoh Isi:**

```ts
import { NextResponse } from "next/server";
import { searchVersesServerUseCase } from "@/features/verse-search/server";
import { isRateLimited } from "@/shared/lib/rateLimit";

export const preferredRegion = "sin1";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "unknown";
  if (isRateLimited(ip, Date.now())) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba lagi sebentar ya." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const result = await searchVersesServerUseCase.execute(body?.query ?? "");
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan server.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
```

---

## 🧠 1. Domain Layer (`domain/`)

Layer ini adalah **otak dari bisnis Anda**. Layer ini murni TypeScript, dipakai bersama (*shared*) oleh Frontend dan Backend API, dan **tidak boleh mengimpor React, Next.js (`next/server`), atau SDK luar (seperti `@google/genai` atau Prisma)**.

* 📁 `domain/entities/Verse.ts`
  * **Fungsi:** Mendefinisikan struktur data murni yang dibutuhkan oleh aplikasi/bisnis Anda.
  * **Contoh Isi:**

```ts
export interface VerseItem {
  reference: string;
  bookSlug: string;
  chapter: number;
  highlightVerses: number[];
  text: string;
  contextSummary: string; // Menggunakan camelCase bersih di Domain
  practicalIllustration: string;
}

export interface VerseSearchResult {
  verses: VerseItem[];
  fromCache?: boolean;
}
```

* 📁 `domain/repositories/VerseRepository.interface.ts`
  * **Fungsi:** Membuat *kontrak* atau janji tentang aksi data yang bisa dilakukan. Domain tidak peduli apakah data diambil dari API Next.js (di sisi Client) atau gabungan Gemini AI + Dataset Lokal / Database (di sisi Server).
  * **Contoh Isi:**

```ts
import { VerseSearchResult } from "../entities/Verse";

export interface IVerseRepository {
  searchVerses(query: string): Promise<VerseSearchResult>;
}
```

* 📁 `domain/usecases/SearchVersesUseCase.ts`
  * **Fungsi:** Berisi aturan bisnis (*business logic*) seperti validasi panjang input, normalisasi teks, atau aturan bisnis lainnya. Menerima repository lewat *constructor*.
  * **Contoh Isi:**

```ts
import { IVerseRepository } from "../repositories/VerseRepository.interface";
import { VerseSearchResult } from "../entities/Verse";

export class SearchVersesUseCase {
  constructor(private verseRepo: IVerseRepository) {}

  async execute(rawQuery: string): Promise<VerseSearchResult> {
    const cleanQuery = rawQuery.trim();

    if (!cleanQuery) {
      throw new Error("Ceritakan dulu apa yang sedang kamu rasakan.");
    }

    if (cleanQuery.length > 250) {
      throw new Error("Ceritamu terlalu panjang. Maksimal 250 karakter ya.");
    }

    return await this.verseRepo.searchVerses(cleanQuery);
  }
}
```

---

## 💾 2. Data Layer (`data/`)

Layer ini bertanggung jawab mengambil data mentah dari sumber eksternal, mengubah formatnya menjadi Entity bersih, dan mengimplementasikan kontrak Domain. Pada Next.js Full-Stack, sumber data dibagi dua: **Client (Fetch ke `/api`)** dan **Server (Gemini SDK / Database)**.

* 📁 `data/dtos/VerseDTO.ts`
  * **Fungsi:** *Data Transfer Object*. Meniru persis struktur data mentah yang dikembalikan oleh Gemini AI atau API JSON.
  * **Contoh Isi:**

```ts
export interface GeneratedVerseDTO {
  book_slug: string;
  chapter: number;
  verse: string;
  context_summary: string;
  practical_illustration: string;
}

export interface VerseApiResponseDTO {
  verses: {
    reference: string;
    bookSlug: string;
    chapter: number;
    highlightVerses: number[];
    text: string;
    context_summary: string;
    practical_illustration: string;
  }[];
}
```

* 📁 `data/mappers/VerseMapper.ts`
  * **Fungsi:** Mengubah data kotor `DTO` menjadi data bersih `VerseItem` (Entity Domain).
  * **Contoh Isi:**

```ts
import { VerseApiResponseDTO } from "../dtos/VerseDTO";
import { VerseItem } from "../../domain/entities/Verse";

export class VerseMapper {
  static toEntity(dto: VerseApiResponseDTO["verses"][number]): VerseItem {
    return {
      reference: dto.reference,
      bookSlug: dto.bookSlug,
      chapter: dto.chapter,
      highlightVerses: dto.highlightVerses,
      text: dto.text,
      contextSummary: dto.context_summary,
      practicalIllustration: dto.practical_illustration,
    };
  }
}
```

* 📁 `data/sources/VerseApiService.ts` *(Khusus Client / Browser)*
  * **Fungsi:** Melakukan HTTP request dari browser ke API Route Next.js (`/api/search-verse`).
  * **Contoh Isi:**

```ts
import { apiClient } from "@/infrastructure/api/apiClient";
import { VerseApiResponseDTO } from "../dtos/VerseDTO";

export class VerseApiService {
  async fetchFromApi(query: string): Promise<VerseApiResponseDTO> {
    const response = await apiClient.post<VerseApiResponseDTO>("/search-verse", { query });
    return response.data;
  }
}
```

* 📁 `data/sources/GeminiVerseSource.ts` *(Khusus Server / API Route)*
  * **Fungsi:** Berkomunikasi langsung dengan `@google/genai` (menggunakan `GEMINI_API_KEY`), mengelola *in-memory cache*, dan membaca teks ayat dari dataset lokal (atau Database di masa depan).
  * **Contoh Isi:**

```ts
import "server-only";
import { GoogleGenAI, Type } from "@google/genai";
import { VerseApiResponseDTO } from "../dtos/VerseDTO";

export class GeminiVerseSource {
  private ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

  async generateAndMatchVerses(query: string): Promise<VerseApiResponseDTO> {
    // 1. Panggil Gemini API dengan responseSchema
    // 2. Cocokkan book_slug, chapter, verse dengan dataset lokal / DB
    // 3. Kembalikan dalam bentuk VerseApiResponseDTO
    throw new Error("Implementasi logika Gemini + Dataset/DB di sini");
  }
}
```

* 📁 `data/repositories/VerseClientRepoImpl.ts` & `VerseServerRepoImpl.ts`
  * **Fungsi:** Implementasi nyata dari `IVerseRepository`. Masing-masing menggabungkan Source dan Mapper sesuai lingkungannya (Client vs Server).
  * **Contoh Isi (`VerseClientRepoImpl.ts`):**

```ts
import { IVerseRepository } from "../../domain/repositories/VerseRepository.interface";
import { VerseSearchResult } from "../../domain/entities/Verse";
import { VerseApiService } from "../sources/VerseApiService";
import { VerseMapper } from "../mappers/VerseMapper";

export class VerseClientRepoImpl implements IVerseRepository {
  constructor(private apiService: VerseApiService) {}

  async searchVerses(query: string): Promise<VerseSearchResult> {
    const rawData = await this.apiService.fetchFromApi(query);
    return {
      verses: rawData.verses.map(VerseMapper.toEntity),
    };
  }
}
```

  * **Contoh Isi (`VerseServerRepoImpl.ts`):**

```ts
import "server-only";
import { IVerseRepository } from "../../domain/repositories/VerseRepository.interface";
import { VerseSearchResult } from "../../domain/entities/Verse";
import { GeminiVerseSource } from "../sources/GeminiVerseSource";
import { VerseMapper } from "../mappers/VerseMapper";

export class VerseServerRepoImpl implements IVerseRepository {
  constructor(private geminiSource: GeminiVerseSource) {}

  async searchVerses(query: string): Promise<VerseSearchResult> {
    const rawData = await this.geminiSource.generateAndMatchVerses(query);
    return {
      verses: rawData.verses.map(VerseMapper.toEntity),
    };
  }
}
```

---

## 🔌 3. Dependency Injection Layer (`di/`)

Layer penghubung agar presentasi dan API Route tidak perlu tahu cara merakit *Source* maupun *Repository*. Dipisah menjadi dua kontainer agar kode server tidak bocor ke browser.

* 📁 `di/VerseClientContainer.ts`
  * **Fungsi:** Merakit UseCase untuk kebutuhan UI/Hooks di browser.
  * **Contoh Isi:**

```ts
import { VerseApiService } from "../data/sources/VerseApiService";
import { VerseClientRepoImpl } from "../data/repositories/VerseClientRepoImpl";
import { SearchVersesUseCase } from "../domain/usecases/SearchVersesUseCase";

const verseApiService = new VerseApiService();
const verseClientRepository = new VerseClientRepoImpl(verseApiService);
export const searchVersesClientUseCase = new SearchVersesUseCase(verseClientRepository);
```

* 📁 `di/VerseServerContainer.ts`
  * **Fungsi:** Merakit UseCase yang sama, tetapi disuntik dengan Server Repository (Gemini / Database) untuk dipakai di `route.ts`.
  * **Contoh Isi:**

```ts
import "server-only";
import { GeminiVerseSource } from "../data/sources/GeminiVerseSource";
import { VerseServerRepoImpl } from "../data/repositories/VerseServerRepoImpl";
import { SearchVersesUseCase } from "../domain/usecases/SearchVersesUseCase";

const geminiVerseSource = new GeminiVerseSource();
const verseServerRepository = new VerseServerRepoImpl(geminiVerseSource);
export const searchVersesServerUseCase = new SearchVersesUseCase(verseServerRepository);
```

---

## 🎨 4. Presentation Layer (`presentation/`)

Layer yang hanya peduli tentang tampilan, interaksi pengguna, dan manajemen state UI. Wajib menambahkan `"use client";` pada komponen yang menggunakan React Hooks atau TanStack Query.

* 📁 `presentation/hooks/useVerseSearchMutation.ts`
  * **Fungsi:** Menghubungkan TanStack Query dengan `searchVersesClientUseCase` dari Client Container.
  * **Contoh Isi:**

```ts
import { useMutation } from "@tanstack/react-query";
import { searchVersesClientUseCase } from "../../di/VerseClientContainer";

export const useVerseSearchMutation = () => {
  return useMutation({
    mutationFn: (query: string) => searchVersesClientUseCase.execute(query),
  });
};
```

* 📁 `presentation/pages/VerseSearchPage.tsx`
  * **Fungsi:** Komponen halaman utama tempat data di-render ke user. Bersih dari logika fetch API langsung.
  * **Contoh Isi:**

```tsx
"use client";

import React, { useState } from "react";
import { useVerseSearchMutation } from "../hooks/useVerseSearchMutation";

export const VerseSearchPage: React.FC = () => {
  const [prompt, setPrompt] = useState("");
  const { mutate, data, isPending, error } = useVerseSearchMutation();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutate(prompt);
  };

  return (
    <main>
      <form onSubmit={handleSubmit}>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ceritakan apa yang sedang kamu rasakan..."
        />
        <button type="submit" disabled={isPending}>
          {isPending ? "Mencari ayat..." : "Temukan Ayat"}
        </button>
      </form>

      {error && <p>{error.message}</p>}

      {data?.verses.map((verse) => (
        <article key={verse.reference}>
          <h2>{verse.reference}</h2>
          <p>{verse.text}</p>
          <p>{verse.practicalIllustration}</p>
        </article>
      ))}
    </main>
  );
};
```

---

## 🚪 5. Feature Public API (`index.ts` & `server.ts`)

Berbeda dengan React SPA yang hanya punya `index.ts`, di Next.js setiap fitur memiliki dua penjaga gawang untuk memisahkan batas Client dan Server:

* 📄 `features/verse-search/index.ts` *(Client-Safe Entry Point)*
  * **Fungsi:** Hanya mengekspor komponen UI, hooks, dan tipe Entity yang aman dijalankan di browser.
  * **Contoh Isi:**

```ts
// Halaman & fitur lain HANYA boleh mengimpor UI dari file ini
export { VerseSearchPage } from "./presentation/pages/VerseSearchPage";
export type { VerseItem, VerseSearchResult } from "./domain/entities/Verse";
```

* 📄 `features/verse-search/server.ts` *(Server-Only Entry Point)*
  * **Fungsi:** Hanya mengekspor Server UseCase untuk dipanggil oleh `app/api/.../route.ts` atau Server Components. Dilindungi `import "server-only";` agar tidak pernah bocor ke bundle browser.
  * **Contoh Isi:**

```ts
import "server-only";

// API Route HANYA boleh mengimpor Server UseCase dari file ini
export { searchVersesServerUseCase } from "./di/VerseServerContainer";
```

---

## 💡 Tips Praktis untuk Implementasi Lanjutan

* **Migrasi ke Database di Masa Depan:** Jika nanti Anda menambahkan PostgreSQL/Prisma atau Supabase, cukup buat `VerseDbSource.ts` di folder `data/sources/` lalu suntikkan ke `VerseServerRepoImpl` di dalam `VerseServerContainer.ts`. File di `domain/`, `presentation/`, dan `app/` tidak perlu diubah sama sekali.
* **Zustand Hook Naming:** Gunakan *camelCase* pada nama file di `presentation/store/` (misal: `useVerseSearchStore.ts`) dan ekspor hook dengan nama serupa (`export const useVerseSearchStore = create(...)`).
* **Larangan Cross-Import:** Jangan pernah mengimpor file dari `features/verse-search/server` di dalam komponen yang memiliki direktif `"use client";`.