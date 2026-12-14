import type { SearchHistoryItem } from "@/src/shared/lib/verse-types";
import { MAX_SEARCH_HISTORY, SEARCH_HISTORY_KEY } from "@/src/shared/lib/prompt-pool";
import { VerseMapper } from "@/src/features/bible/data/mappers/VerseMapper";

export class VerseLocalStorageSource {
  read(): SearchHistoryItem[] {
    if (typeof window === "undefined") return [];
    try {
      const stored = JSON.parse(
        localStorage.getItem(SEARCH_HISTORY_KEY) ?? "[]",
      );
      if (!Array.isArray(stored)) return [];
      return stored
        .slice(0, MAX_SEARCH_HISTORY)
        .flatMap((item): SearchHistoryItem[] => {
          if (
            item &&
            typeof item === "object" &&
            "query" in item &&
            typeof item.query === "string" &&
            "verses" in item &&
            Array.isArray(item.verses)
          ) {
            const verses = (item.verses as unknown[])
              .map((verse: unknown) => VerseMapper.toEntity(verse))
              .filter((verse): verse is SearchHistoryItem["verses"][number] => verse !== null);
            return [{ query: item.query, verses }];
          }
          return [];
        });
    } catch {
      return [];
    }
  }

  save(history: SearchHistoryItem[]) {
    if (typeof window === "undefined") return;
    localStorage.setItem(
      SEARCH_HISTORY_KEY,
      JSON.stringify(history.slice(0, MAX_SEARCH_HISTORY)),
    );
  }
}
