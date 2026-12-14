"use client";

import type { RefObject } from "react";
import type { Verse } from "@/src/shared/lib/verse-types";

interface VerseStoryTemplateProps {
  verse: Verse | null;
  templateRef: RefObject<HTMLDivElement | null>;
}

export function VerseStoryTemplate({
  verse,
  templateRef,
}: VerseStoryTemplateProps) {
  if (!verse) return null;

  const verseFontSize =
    verse.text.length > 260
      ? "text-[34px] leading-[1.55]"
      : "text-[42px] leading-[1.5]";

  return (
    <div
      aria-hidden="true"
      className="fixed -left-[9999px] top-0 pointer-events-none select-none"
    >
      <div
        ref={templateRef}
        className="w-[1080px] h-[1920px] flex flex-col justify-between px-[96px] py-[250px] bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 text-white font-sans"
      >
        <div className="flex items-center gap-3 opacity-80">
          <span className="h-3 w-3 rounded-full bg-amber-400" />
          <span className="text-[26px] tracking-[0.2em] uppercase font-semibold text-amber-200">
            VerseMate Youth
          </span>
        </div>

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

        <div className="flex items-center justify-between text-[24px] text-slate-400 opacity-75">
          <span>Temukan ayat sesuai pergumulanmu</span>
          <span>versemate.app</span>
        </div>
      </div>
    </div>
  );
}
