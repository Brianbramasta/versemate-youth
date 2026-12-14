import type { BibleRepository } from "@/src/features/bible/domain/repositories/BibleRepository.interface";
import type { Chapter, VerseSearchResult } from "@/src/features/bible/domain/entities/Bible";
import { BibleApiService } from "@/src/features/bible/data/sources/BibleApiService";
import { VerseMapper } from "@/src/features/bible/data/mappers/VerseMapper";

export class BibleClientRepoImpl implements BibleRepository {
  constructor(private readonly apiService: BibleApiService) {}

  async searchVerses(query: string): Promise<VerseSearchResult> {
    const data = await this.apiService.searchVerses(query);
    if (!Array.isArray(data.verses) || data.verses.length !== 3) {
      throw new Error("Jawaban belum lengkap. Coba cari sekali lagi ya.");
    }
    const verses = data.verses
      .map((verse) => VerseMapper.toEntity(verse))
      .filter((verse): verse is VerseSearchResult["verses"][number] => verse !== null);
    if (verses.length !== 3) {
      throw new Error("Jawaban belum lengkap. Coba cari sekali lagi ya.");
    }
    return {
      verses,
      fromCache: data.cache,
    };
  }

  async getChapter(
    bookSlug: string,
    chapter: number,
  ): Promise<Chapter | null> {
    const data = await this.apiService.getChapter(bookSlug, chapter);
    return data.error ? null : data;
  }
}
