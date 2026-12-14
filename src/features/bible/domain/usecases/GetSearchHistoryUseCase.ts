import type { SearchHistoryItem } from "@/src/shared/lib/verse-types";
import type { VerseLocalStorageSource } from "@/src/features/bible/data/sources/VerseLocalStorageSource";

export class GetSearchHistoryUseCase {
  constructor(private readonly source: VerseLocalStorageSource) {}

  execute(): SearchHistoryItem[] {
    return this.source.read();
  }
}
