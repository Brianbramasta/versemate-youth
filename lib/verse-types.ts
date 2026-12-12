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
