export class HttpError extends Error {
  constructor(
    public status: 400 | 401 | 403 | 404 | 413 | 429 | 503,
    message: string,
  ) {
    super(message)
  }
}

export const fail = (status: HttpError['status'], message: string): never => {
  throw new HttpError(status, message)
}
