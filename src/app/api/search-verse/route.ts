import { searchVersesServerUseCase } from "@/src/features/bible/server";

export const preferredRegion = "sin1";

export async function POST(request: Request) {
  return searchVersesServerUseCase.execute(request);
}
