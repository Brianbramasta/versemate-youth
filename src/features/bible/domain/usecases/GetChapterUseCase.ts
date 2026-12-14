import type { BibleRepository } from "@/src/features/bible/domain/repositories/BibleRepository.interface";

export class GetChapterUseCase {
  constructor(private readonly repository: BibleRepository) {}

  execute(bookSlug: string, chapter: number) {
    return this.repository.getChapter(bookSlug, chapter);
  }
}
