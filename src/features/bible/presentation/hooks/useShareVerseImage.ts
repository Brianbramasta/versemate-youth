"use client";

import { useRef, useState } from "react";
import { elementToPngBlob } from "@/src/infrastructure/media/imageGenerator";
import type { Verse } from "@/src/shared/lib/verse-types";

export type StoryTheme = "dark" | "cream";

export function useShareVerseImage() {
  const templateRef = useRef<HTMLDivElement | null>(null);
  const [activeVerse, setActiveVerse] = useState<Verse | null>(null);
  const [storyTheme, setStoryTheme] = useState<StoryTheme>("cream");
  const [showReflection, setShowReflection] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [shareError, setShareError] = useState("");

  function previewVerse(verse: Verse) {
    setShareError("");
    setShowReflection(true);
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
      if (!templateRef.current) {
        throw new Error("Template gambar ayat belum tersedia.");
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

      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        let canShareFiles = false;
        if (typeof navigator.canShare === "function") {
          canShareFiles = navigator.canShare({ files: [file] });
        }

        if (canShareFiles) {
          await navigator.share({
            files: [file],
            title: verse.reference,
            text: `${verse.reference} — VerseMate Youth`,
          });
          return;
        }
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
      const errorName =
        error && typeof error === "object" && "name" in error
          ? String(error.name)
          : "";

      if (errorName === "AbortError") return;

      if (errorName === "NotAllowedError") {
        setShareError("Browser menolak berbagi. Buka halaman lewat HTTPS dan coba lagi.");
        return;
      }

      if (errorName === "InvalidStateError") {
        setShareError("Panggilan berbagi masih aktif. Tutup dialog berbagi lalu coba lagi.");
        return;
      }

      setShareError("Gambar belum bisa dibuat atau browser menolak berbagi. Coba lagi.");
    } finally {
      setIsGenerating(false);
    }
  }

  return {
    activeVerse,
    storyTheme,
    setStoryTheme,
    showReflection,
    setShowReflection,
    templateRef,
    isGenerating,
    shareError,
    previewVerse,
    closePreview,
    shareOrDownloadVerse,
  };
}
