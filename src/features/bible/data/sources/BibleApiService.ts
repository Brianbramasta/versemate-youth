import { apiClient } from "@/src/infrastructure/api/apiClient";
import axios from "axios";
import type {
  ChapterResponseDTO,
  VerseSearchResponseDTO,
} from "@/src/features/bible/data/dtos/VerseDTO";

export class BibleApiService {
  async searchVerses(query: string, signal?: AbortSignal) {
    try {
      const response = await apiClient.post<VerseSearchResponseDTO>(
        "/api/search-verse",
        { query },
        { signal },
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError<{ error?: string }>(error)) {
        throw new Error(
          error.response?.data?.error ||
            "Ada kendala saat mencari ayat. Coba lagi ya.",
        );
      }
      throw error instanceof Error
        ? error
        : new Error("Koneksi sedang bermasalah. Coba lagi beberapa saat ya.");
    }
  }

  async getChapter(bookSlug: string, chapter: number, signal?: AbortSignal) {
    try {
      const response = await apiClient.get<ChapterResponseDTO>(
        "/api/chapter",
        {
          params: { book: bookSlug, chapter },
          signal,
        },
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError<{ error?: string }>(error)) {
        throw new Error(
          error.response?.data?.error || "Pasal belum bisa dimuat.",
        );
      }
      throw error instanceof Error
        ? error
        : new Error("Pasal belum bisa dimuat.");
    }
  }
}
