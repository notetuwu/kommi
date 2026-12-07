export class HttpError extends Error {
  constructor(
    public status: 400 | 401 | 403 | 404 | 413 | 429 | 503,
    message: string,
    /** Sent along with the message, for the few answers the page has to tell apart. */
    public extra: Record<string, unknown> = {},
  ) {
    super(message)
  }
}

export const fail = (status: HttpError['status'], message: string, extra?: Record<string, unknown>): never => {
  throw new HttpError(status, message, extra)
}
