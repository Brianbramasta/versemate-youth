import { searchVersesServerUseCase } from "@/src/features/bible/server";

export async function POST(request: Request) {
  return searchVersesServerUseCase.execute(request);
}
