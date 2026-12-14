import { getChapterServerUseCase } from "@/src/features/bible/server";

export async function GET(request: Request) {
  return getChapterServerUseCase.execute(request);
}
