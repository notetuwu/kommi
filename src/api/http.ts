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

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      // The browser sets the multipart header (with its boundary) itself for FormData.
      headers: body === undefined || body instanceof FormData ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Could not reach the server. Check your connection.')
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    // Session expired while working in the dashboard: send the artist back to the login page.
    if (res.status === 401 && path.startsWith('/admin/') && path !== '/admin/login' && path !== '/admin/me') {
      window.location.assign('/admin/login')
    }
    throw new ApiError(res.status, data?.error ?? 'Something went wrong.', data?.needCode === true)
  }
  return data as T
}

/** A multipart form with text fields and image files. */
export function imageForm(files: File[], fields: Record<string, string> = {}): FormData {
  const form = new FormData()
  for (const [key, value] of Object.entries(fields)) form.append(key, value)
  for (const file of files) form.append('images', file)
  return form
}
