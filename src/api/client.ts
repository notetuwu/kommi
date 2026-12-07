import { hc } from 'hono/client'
import type { AppType } from '../../server/api-type'
import { ApiError } from './http'

/**
 * Every request goes out with the login cookie. A write with nothing to send still says it is JSON,
 * which the server asks of all writes.
 */
const sameOriginFetch: typeof fetch = async (input, init) => {
  const headers = new Headers(init?.headers)
  const isWrite = !['GET', 'HEAD'].includes(init?.method ?? 'GET')
  const empty = isWrite && init?.body == null
  if (empty) headers.set('Content-Type', 'application/json')

  try {
    return await fetch(input, { ...init, headers, body: empty ? '{}' : init?.body, credentials: 'same-origin' })
  } catch {
    throw new ApiError(0, 'Could not reach the server. Check your connection.')
  }
}

/**
 * The typed API client. Addresses, inputs and answers come from the server's own route definitions
 * (server/api-type.ts), so a typo or a changed field is a compile error, not a surprise at run time.
 *
 *   const entries = await send(client.admin.waitlist.$get())
 */
export const client = hc<AppType>(`${window.location.origin}/api`, { fetch: sameOriginFetch })

/** Waits for a call made with `client` and returns its answer, or throws an ApiError with the server's message. */
export async function send<Res extends { json(): Promise<unknown> }>(
  call: Promise<Res>,
): Promise<Awaited<ReturnType<Res['json']>>> {
  const res = (await call) as unknown as Response
  const data: unknown = await res.json().catch(() => null)
  if (res.ok) return data as Awaited<ReturnType<Res['json']>>
  const path = new URL(res.url).pathname
  // Session expired while working in the dashboard: send the artist back to the login page.
  const loggedOut =
    res.status === 401 && path.startsWith('/api/admin/') && !['/api/admin/login', '/api/admin/me'].includes(path)
  if (loggedOut) window.location.assign('/admin/login')
  const problem = (data ?? {}) as { error?: string; needCode?: boolean }

  throw new ApiError(res.status, problem.error ?? 'Something went wrong.', problem.needCode === true)
}
