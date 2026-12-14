import type { SearchHistoryItem, Verse } from "@/src/shared/lib/verse-types";
import type { VerseLocalStorageSource } from "@/src/features/bible/data/sources/VerseLocalStorageSource";

export class SaveSearchHistoryUseCase {
  constructor(private readonly source: VerseLocalStorageSource) {}

  execute(query: string, verses: Verse[], current: SearchHistoryItem[]) {
    const normalized = query.trim();
    if (!normalized) return current;
    const next = [
      { query: normalized, verses },
      ...current.filter((item) => item.query !== normalized),
    ].slice(0, 5);
    this.source.save(next);
    return next;
  }
}
