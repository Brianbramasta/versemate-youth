import { BibleServerRepositoryImpl } from "@/src/features/bible/data/repositories/BibleServerRepositoryImpl";
import { GetChapterUseCase } from "@/src/features/bible/domain/usecases/GetChapterUseCase";
import { SearchVersesUseCase } from "@/src/features/bible/domain/usecases/SearchVersesUseCase";
import { GeminiVerseSource } from "@/src/features/bible/data/sources/GeminiVerseSource";

const repository = new BibleServerRepositoryImpl();

export function createGetChapterUseCase() {
  return new GetChapterUseCase(repository);
}

export function createSearchVersesUseCase(
  executor: (request: Request) => Promise<Response>,
) {
  return new SearchVersesUseCase(executor);
}

export const searchVersesServerUseCase =
  createSearchVersesUseCase(GeminiVerseSource.searchVerses);

export const getChapterServerUseCase =
  createSearchVersesUseCase(GeminiVerseSource.getChapter);
import "server-only";

