export type Verse = {
  reference: string;
  bookSlug: string;
  chapter: number;
  highlightVerses: number[];
  text: string;
  context_summary: string;
  practical_illustration: string;
};

export type SearchHistoryItem = {
  query: string;
  verses: Verse[];
};

export type ChapterResponse = {
  bookSlug: string;
  bookName: string;
  chapter: number;
  totalChapters: number;
  verses: {
    verse: number;
    text: string;
  }[];
};
