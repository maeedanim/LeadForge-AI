
export class ResendApiError extends Error {
  constructor(
    message: string,
    public readonly retryable: boolean,
    public readonly statusCode: number | null = null,
    public readonly retryAfterMs: number | null = null,
  ) {
    super(message);
    this.name = 'ResendApiError';
  }
}
