export class SearchVersesUseCase {
  constructor(private readonly executor: (request: Request) => Promise<Response>) {}

  execute(request: Request) {
    return this.executor(request);
  }
}
