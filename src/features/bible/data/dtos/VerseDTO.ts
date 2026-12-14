export type VerseDTO = {
  reference: string;
  bookSlug: string;
  chapter: number;
  highlightVerses: number[];
  text: string;
  context_summary: string;
  practical_illustration: string;
};

export type VerseSearchResponseDTO = {
  verses: VerseDTO[];
  cache?: boolean;
  error?: string;
};

export type ChapterResponseDTO = {
  bookSlug: string;
  bookName: string;
  chapter: number;
  totalChapters: number;
  verses: {
    verse: number;
    text: string;
  }[];
  error?: string;
};
