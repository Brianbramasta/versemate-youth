export type Verse = {
  reference: string;
  text: string;
  context_summary: string;
  practical_illustration: string;
};

export type SearchHistoryItem = {
  query: string;
  verses: Verse[];
};
