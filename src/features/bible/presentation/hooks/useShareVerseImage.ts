"use client";

import { useRef, useState } from "react";
import { elementToPngBlob } from "@/src/infrastructure/media/imageGenerator";
import type { Verse } from "@/src/shared/lib/verse-types";

function waitForTemplateRender(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => resolve());
    });
  });
}

export function useShareVerseImage() {
  const templateRef = useRef<HTMLDivElement | null>(null);
  const [activeVerse, setActiveVerse] = useState<Verse | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [shareError, setShareError] = useState("");

  function previewVerse(verse: Verse) {
    setShareError("");
    setActiveVerse(verse);
  }

  function closePreview() {
    if (!isGenerating) {
      setActiveVerse(null);
      setShareError("");
    }
  }

  async function shareOrDownloadVerse(verse: Verse) {
    if (isGenerating) return;

    setIsGenerating(true);
    setShareError("");
    setActiveVerse(verse);

    try {
      await waitForTemplateRender();

      if (!templateRef.current) {
        throw new Error("Template gambar ayat belum siap.");
      }

      const blob = await elementToPngBlob(templateRef.current, {
        width: 1080,
        height: 1920,
        pixelRatio: 2,
      });

      const safeFileName = `${verse.reference
        .replace(/[^a-zA-Z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .toLowerCase() || "ayat"}.png`;
      const file = new File([blob], safeFileName, { type: "image/png" });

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

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = safeFileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }
      setShareError("Gambar belum bisa dibuat. Coba lagi sebentar ya.");
    } finally {
      setIsGenerating(false);
    }
  }

  return {
    activeVerse,
    templateRef,
    isGenerating,
    shareError,
    previewVerse,
    closePreview,
    shareOrDownloadVerse,
  };
}
