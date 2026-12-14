"use client";

import type { RefObject } from "react";
import type { Verse } from "@/src/shared/lib/verse-types";
import type { StoryTheme } from "@/src/features/bible/presentation/hooks/useShareVerseImage";
import { sanitizeBibleText } from "@/src/shared/lib/bible-reference";

interface VerseStoryTemplateProps {
  verse: Verse | null;
  templateRef: RefObject<HTMLDivElement | null>;
  theme: StoryTheme;
  showReflection: boolean;
}

export function VerseStoryTemplate({
  verse,
  templateRef,
  theme,
  showReflection,
}: VerseStoryTemplateProps) {
  if (!verse) return null;
  const cleanVerseText = sanitizeBibleText(verse.text);

  const verseFontSize =
    cleanVerseText.length > 260
      ? "text-[34px] leading-[1.55]"
      : "text-[42px] leading-[1.5]";
  const isCream = theme === "cream";

  return (
    <div
      aria-hidden="true"
      className="fixed -left-[9999px] top-0 pointer-events-none select-none"
    >
      <div
        ref={templateRef}
        className={`w-[1080px] h-[1920px] flex flex-col justify-between px-[96px] pt-[250px] pb-[190px] font-sans ${
          isCream
            ? "bg-[#FAF7F2] text-[#292524]"
            : "bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 text-white"
        }`}
      >
        <div className="flex items-center gap-3 opacity-80">
          <span className={`h-3 w-3 rounded-full ${isCream ? "bg-amber-700" : "bg-amber-400"}`} />
          <span className={`text-[26px] tracking-[0.2em] uppercase font-semibold ${isCream ? "text-amber-800" : "text-amber-200"}`}>
            VerseMate Youth
          </span>
        </div>

        <div className="my-auto space-y-12">
          <p className={`${verseFontSize} font-serif ${isCream ? "text-[#292524]" : "text-slate-50"}`}>
            &ldquo;{cleanVerseText}&rdquo;
          </p>

          <div className={`pt-4 border-t flex items-center justify-between ${isCream ? "border-stone-300" : "border-white/15"}`}>
            <span className={`text-[36px] font-bold ${isCream ? "text-amber-800" : "text-amber-300"}`}>
              {verse.reference}
            </span>
            <span className={`text-[24px] px-4 py-1.5 rounded-full ${isCream ? "bg-stone-200 text-stone-700" : "bg-white/10 text-slate-200"}`}>
              TB
            </span>
          </div>
          {showReflection && verse.practical_illustration && (
            <p className={`text-[28px] leading-[1.5] pt-2 opacity-80 italic ${isCream ? "text-stone-600" : "text-slate-300"}`}>
              {verse.practical_illustration}
            </p>
          )}
        </div>

        <div className={`flex items-center justify-between text-[24px] opacity-75 ${isCream ? "text-stone-500" : "text-slate-400"}`}>
          <span>Temukan ayat sesuai pergumulanmu</span>
          <span>versemate.rakitlab.web.id</span>
        </div>
      </div>
    </div>
  );
}
