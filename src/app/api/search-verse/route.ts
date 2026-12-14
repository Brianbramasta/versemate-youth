import { postVerseSearch } from "@/src/features/bible/server";

export async function POST(request: Request) {
  return postVerseSearch(request);
}
