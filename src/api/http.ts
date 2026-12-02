export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    /** Login only: the password was right and a code from the authenticator app is needed. */
    public needCode = false,
  ) {
    super(message)
  }
}
