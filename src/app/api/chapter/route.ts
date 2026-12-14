import { getChapter } from "@/src/features/bible/chapter-server";

export async function GET(request: Request) {
  return getChapter(request);
}
