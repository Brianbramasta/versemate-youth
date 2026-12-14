import { BibleApiService } from "@/src/features/bible/data/sources/BibleApiService";
import { BibleClientRepoImpl } from "@/src/features/bible/data/repositories/BibleClientRepoImpl";
import { SearchVersesUseCase } from "@/src/features/bible/domain/usecases/SearchVersesUseCase";
import { GetChapterUseCase } from "@/src/features/bible/domain/usecases/GetChapterUseCase";
import { VerseLocalStorageSource } from "@/src/features/bible/data/sources/VerseLocalStorageSource";
import { GetSearchHistoryUseCase } from "@/src/features/bible/domain/usecases/GetSearchHistoryUseCase";
import { SaveSearchHistoryUseCase } from "@/src/features/bible/domain/usecases/SaveSearchHistoryUseCase";

const bibleApiService = new BibleApiService();
const bibleClientRepository = new BibleClientRepoImpl(bibleApiService);

export const searchVersesClientUseCase =
  new SearchVersesUseCase(bibleClientRepository);
export const getChapterClientUseCase =
  new GetChapterUseCase(bibleClientRepository);

const verseLocalStorageSource = new VerseLocalStorageSource();
export const getSearchHistoryUseCase =
  new GetSearchHistoryUseCase(verseLocalStorageSource);
export const saveSearchHistoryUseCase =
  new SaveSearchHistoryUseCase(verseLocalStorageSource);
