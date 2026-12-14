import type { BibleRepository } from "@/src/features/bible/domain/repositories/BibleRepository.interface";
import type { VerseSearchResult } from "@/src/features/bible/domain/entities/Bible";

export class SearchVersesUseCase {
  constructor(
    private readonly repositoryOrExecutor:
      | BibleRepository
      | ((request: Request) => Promise<Response>),
  ) {}

  execute(input: string): Promise<VerseSearchResult>;
  execute(input: Request): Promise<Response>;
  async execute(input: string | Request): Promise<VerseSearchResult | Response> {
    if (typeof input !== "string") {
      if (typeof this.repositoryOrExecutor === "function") {
        return this.repositoryOrExecutor(input);
      }
      throw new Error("Server Request tidak didukung oleh repository ini.");
    }

    const query = input.trim();
    if (!query) {
      throw new Error("Ceritakan dulu apa yang sedang kamu rasakan.");
    }
    if (query.length > 250) {
      throw new Error("Ceritamu terlalu panjang. Maksimal 250 karakter ya.");
    }
    if (typeof this.repositoryOrExecutor === "function") {
      throw new Error("Executor pencarian tidak mendukung query string.");
    }
    const result = await this.repositoryOrExecutor.searchVerses(query);
    if (!Array.isArray(result.verses) || result.verses.length !== 3) {
      throw new Error("Jawaban belum lengkap. Coba cari sekali lagi ya.");
    }
    return result;
  }
}
