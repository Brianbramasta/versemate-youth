import type { Verse } from "@/src/features/bible/domain/entities/Bible";
import type { VerseDTO } from "@/src/features/bible/data/dtos/VerseDTO";
import {
  parseBibleReference,
  sanitizeBibleText,
} from "@/src/shared/lib/bible-reference";

export class VerseMapper {
  static toEntity(dto: unknown): Verse | null {
    if (!dto || typeof dto !== "object") return null;
    const value = dto as Partial<VerseDTO>;
    if (
      typeof value.reference !== "string" ||
      typeof value.text !== "string" ||
      typeof value.context_summary !== "string" ||
      typeof value.practical_illustration !== "string"
    ) {
      return null;
    }
    const parsed = parseBibleReference(value.reference);
    if (!parsed) return null;
    return {
      reference: value.reference,
      bookSlug: parsed.bookSlug,
      chapter: parsed.chapter,
      highlightVerses: parsed.highlightVerses,
      text: sanitizeBibleText(value.text),
      context_summary: value.context_summary,
      practical_illustration: value.practical_illustration,
    };
  }
}
