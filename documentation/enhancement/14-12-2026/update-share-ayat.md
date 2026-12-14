# 🖼️ Dokumentasi Fitur: Generate Gambar Ayat (Share to IG Story / WA Status)

Dokumentasi ini menjelaskan rancangan teknis dan implementasi fitur berbagi ayat sebagai gambar estetik rasio **9:16 (1080x1920px)** siap unggah ke Instagram Story dan WhatsApp Status menggunakan pendekatan **Client-side Rendering (`html-to-image`)**.

---

## 1. Keputusan Arsitektur (Client-Side vs Server/Edge)

* **Pendekatan Terpilih**: `html-to-image` (Client-side DOM-to-PNG).
* **Alasan Teknis**:
  * **Nol Beban Server**: Seluruh proses render gambar berjalan di browser perangkat pengguna tanpa memakai kuota *Edge/Serverless Function* Vercel.
  * **Mendukung Web Share API Native**: Hasil render berupa `Blob`/`File` dapat langsung dikirim ke aplikasi Instagram atau WhatsApp di perangkat *mobile* menggunakan `navigator.share({ files })`.
  * **Bebas Interaksi Real-Time**: Memungkinkan pengguna mengganti tema latar belakang secara instan sebelum mengunduh atau membagikan gambar.

---

## 2. Diagram Alur Kerja (Client-Side Flow)

```mermaid
flowchart TD
    Click(["User Klik Tombol 'Bagikan Gambar'"]) --> RenderHidden["Render VerseStoryTemplate (1080x1920px Off-screen)"]
    RenderHidden --> Hook["useShareVerseImage.ts (Presentation Hook)"]
    Hook --> Infra["elementToPngBlob() (infrastructure/media/imageGenerator.ts)"]
    Infra --> Convert["html-to-image: DOM -> PNG Blob (pixelRatio: 2)"]
    Convert --> CheckShare{"Cek Dukungan Web Share API (navigator.canShare)"}
    
    CheckShare -- "Didukung (Mobile Browser)" --> NativeShare["navigator.share({ files: [pngFile] }) -> IG Story / WA Status"]
    CheckShare -- "Tidak Didukung (Desktop)" --> AutoDownload["Trigger Download File .png Otomatis"]
```

---

## 3. Penempatan File dalam Clean Architecture

```text
src/
├── infrastructure/
│   └── media/
│       └── imageGenerator.ts               # Wrapper library html-to-image (isolasi pihak ketiga)
│
└── features/
    └── bible/
        └── presentation/
            ├── components/
            │   ├── VerseCard.tsx           # Tombol trigger "Bagikan Gambar"
            │   └── VerseStoryTemplate.tsx  # Kanvas hidden 1080x1920px (Safe Zone IG/WA)
            └── hooks/
                └── useShareVerseImage.ts   # Orkestrasi generate Blob, Web Share API, & fallback download
```

---

## 4. Implementasi Kode Lengkap

### A. Infrastructure Wrapper (`src/infrastructure/media/imageGenerator.ts`)
Mengisolasi pemanggilan `html-to-image` agar komponen UI dan *hooks* tidak bergantung langsung pada pustaka eksternal.

```ts
import { toBlob } from "html-to-image";

export interface ImageExportOptions {
  width?: number;
  height?: number;
  pixelRatio?: number;
}

export async function elementToPngBlob(
  element: HTMLElement,
  options: ImageExportOptions = {},
): Promise<Blob> {
  const { width = 1080, height = 1920, pixelRatio = 2 } = options;

  const blob = await toBlob(element, {
    cacheBust: true,
    width,
    height,
    pixelRatio,
    style: {
      transform: "none",
      left: "0",
      top: "0",
    },
  });

  if (!blob) {
    throw new Error("Gagal mengonversi kartu ayat menjadi gambar.");
  }

  return blob;
}
```

### B. Custom Hook (`src/features/bible/presentation/hooks/useShareVerseImage.ts`)
Menangani konversi `RefObject` menjadi file PNG, membuka *share sheet* native di HP, atau otomatis mengunduh file di desktop.

```ts
"use client";

import { useRef, useState } from "react";
import { elementToPngBlob } from "@/src/infrastructure/media/imageGenerator";
import type { Verse } from "@/src/shared/lib/verse-types";

export function useShareVerseImage() {
  const templateRef = useRef<HTMLDivElement | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [shareError, setShareError] = useState("");

  async function shareOrDownloadVerse(verse: Verse) {
    if (!templateRef.current || isGenerating) return;

    setIsGenerating(true);
    setShareError("");

    try {
      const blob = await elementToPngBlob(templateRef.current, {
        width: 1080,
        height: 1920,
        pixelRatio: 2,
      });

      const safeFileName = `${verse.reference.replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase()}.png`;
      const file = new File([blob], safeFileName, { type: "image/png" });

      // Gunakan Web Share API jika perangkat mendukung berbagi file (Android / iOS)
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: verse.reference,
          text: `${verse.reference} — VerseMate Youth`,
        });
        return;
      }

      // Fallback otomatis untuk browser desktop: unduh file PNG
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = safeFileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      // Abaikan jika pengguna membatalkan dialog share secara manual
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }
      setShareError("Gambar belum bisa dibuat. Coba lagi sebentar ya.");
    } finally {
      setIsGenerating(false);
    }
  }

  return {
    templateRef,
    isGenerating,
    shareError,
    shareOrDownloadVerse,
  };
}
```

### C. Kanvas Template Story (`src/features/bible/presentation/components/VerseStoryTemplate.tsx`)
Dirender di luar layar (*off-screen*) dengan memperhatikan **Safe Zone IG Story & WA Status** (*padding* atas & bawah minimal `240px`) serta penyesuaian ukuran huruf otomatis untuk ayat panjang.

```tsx
"use client";

import React from "react";
import type { Verse } from "@/src/shared/lib/verse-types";

interface VerseStoryTemplateProps {
  verse: Verse | null;
  templateRef: React.RefObject<HTMLDivElement | null>;
}

export const VerseStoryTemplate: React.FC<VerseStoryTemplateProps> = ({
  verse,
  templateRef,
}) => {
  if (!verse) return null;

  // Penyesuaian ukuran font otomatis agar ayat panjang tidak terpotong
  const textLength = verse.text.length;
  const verseFontSize =
    textLength > 260 ? "text-[34px] leading-[1.55]" : "text-[42px] leading-[1.5]";

  return (
    <div
      aria-hidden="true"
      className="fixed -left-[9999px] top-0 pointer-events-none select-none"
    >
      <div
        ref={templateRef}
        className="w-[1080px] h-[1920px] flex flex-col justify-between px-[96px] py-[250px] bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 text-white font-sans"
      >
        {/* Header / Badge Aplikasi */}
        <div className="flex items-center gap-3 opacity-80">
          <span className="h-3 w-3 rounded-full bg-amber-400" />
          <span className="text-[26px] tracking-[0.2em] uppercase font-semibold text-amber-200">
            VerseMate Youth
          </span>
        </div>

        {/* Konten Utama Ayat */}
        <div className="my-auto space-y-10">
          <p className={`${verseFontSize} font-serif text-slate-50`}>
            &ldquo;{verse.text}&rdquo;
          </p>

          <div className="pt-4 border-t border-white/15 flex items-center justify-between">
            <span className="text-[36px] font-bold text-amber-300">
              {verse.reference}
            </span>
            <span className="text-[24px] px-4 py-1.5 rounded-full bg-white/10 text-slate-200">
              TB
            </span>
          </div>

          <p className="text-[28px] leading-[1.5] text-slate-300 italic">
            {verse.practical_illustration}
          </p>
        </div>

        {/* Footer Watermark Halus */}
        <div className="flex items-center justify-between text-[24px] text-slate-400 opacity-75">
          <span>Temukan ayat sesuai pergumulanmu</span>
          <span>versemate.app</span>
        </div>
      </div>
    </div>
  );
};
```

---

## 5. Checklist Pemasangan & Pengujian

- [ ] Jalankan `npm install html-to-image` di terminal proyek.
- [ ] Pasang `<VerseStoryTemplate verse={selectedVerse} templateRef={templateRef} />` satu kali di tingkat halaman (`VerseSearchPage.tsx`) agar DOM tidak dirender berulang kali per kartu.
- [ ] Uji tombol **Bagikan Gambar** dengan ayat yang sangat panjang (misalnya 3–4 ayat berurutan) untuk memastikan teks tetap berada di dalam *Safe Zone*.
- [ ] Uji di perangkat *mobile* (Android/iOS) untuk memverifikasi munculnya opsi **Instagram Stories** dan **WhatsApp Status** pada menu berbagi bawaan HP.
