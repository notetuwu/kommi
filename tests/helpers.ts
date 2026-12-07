import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { hc } from 'hono/client'
import sharp from 'sharp'
import { expect } from 'vitest'
import type { AppType } from '../server/api-type'

const ORIGIN = 'http://localhost'

export const OWNER = { username: 'owner', password: 'correct horse battery' }

/**
 * Starts a fresh, empty site for one test file. The app runs inside the test: there is no server to
 * start and no network. With `email: true` the site behaves as if email were connected (nothing is
 * really sent), which switches on the waitlist and request confirmation.
 *
 *   const site = await startSite()
 *   const artist = site.browser()
 *   await artist.login()
 *   const overview = await ok(artist.api.admin.commissions.$get())
 */
export async function startSite(options: { email?: boolean } = {}) {
  const dataDir = fs.mkdtempSync(path.join(process.env.KOMMI_TEST_DIR ?? os.tmpdir(), 'site-'))

  Object.assign(process.env, { DATA_DIR: dataDir, CONFIG_DIR: path.join(dataDir, 'config') })

  // Nothing listens at this address; it only has to look set up.
  if (options.email)
    Object.assign(process.env, {
      SMTP_HOST: '127.0.0.1',
      SMTP_PORT: '9',
      MAIL_FROM: 'Test Artist <artist@example.com>',
      NOTIFY_EMAIL: 'artist@example.com',
    })

  // Imported only now, because the app reads the settings above the moment it loads.
  const { app } = await import('../server/app')
  const { stampAt } = await import('../server/requests/suspicion')

  /** A visitor or a logged-in artist. Each browser keeps its own login cookie, like a real one. */
  function browser(ip = '127.0.0.1') {
    let cookie = ''
    const send: typeof fetch = async (input, init) => {
      const headers = new Headers(init?.headers)
      if (!headers.has('origin')) headers.set('origin', ORIGIN)
      headers.set('host', 'localhost')
      headers.set('x-forwarded-for', ip)
      if (cookie) headers.set('cookie', cookie)
      // The server asks every write to be JSON, also one with nothing to send.
      // A request comes from a form that was open for a minute, unless the test says otherwise.
      const body = init?.body
      if (body instanceof FormData && String(input).endsWith('/public/requests') && !body.has('stamp'))
        body.set('stamp', stampAt(Date.now() - 60_000))

      const empty = !['GET', 'HEAD'].includes(init?.method ?? 'GET') && init?.body == null
      if (empty) headers.set('content-type', 'application/json')
      const res = await app.request(input as string | URL, { ...init, headers, body: empty ? '{}' : init?.body })
      const fresh = res.headers.get('set-cookie')
      if (fresh) cookie = fresh.split(';')[0]

      return res
    }

    const api = hc<AppType>(`${ORIGIN}/api`, { fetch: send })

    return {
      api,
      /** For the few requests the typed client cannot make, such as a raw file upload or a forged one. */
      fetch: (address: string, init?: RequestInit) => send(`${ORIGIN}/api${address}`, init),
      /** Logs in as the owner, creating the account on first use. */
      async login() {
        await api.public.setup.$post({
          json: { code: 'dev', ...OWNER, artistName: 'Test Artist', currency: 'EUR', accent: '#3f8f6b' },
        })
        await ok(api.admin.login.$post({ json: OWNER }))
      },
    }
  }

  /** A logged-in artist and a client whose request has just come in, with one picture. */
  async function withRequest() {
    const artist = browser()

    await artist.login()
    const client = browser()
    const form = {
      name: 'Alex Example',
      contact: 'alex@example.com',
      description: 'A portrait of my cat, please.',
      images: [image()],
    }

    const answer = await ok(client.api.public.requests.$post({ form }))
    const overview = await ok(artist.api.admin.commissions.$get())

    return { artist, client, code: 'code' in answer ? answer.code : '', id: String(overview.commissions[0].id) }
  }

  return { browser, withRequest }
}

/** What a call with the typed client, or with `fetch`, comes back with. */
type Answer = { ok: boolean; status: number; json(): Promise<unknown>; text(): Promise<string> }

/** Waits for a call, makes sure it worked, and returns its answer. */
export async function ok<Res extends Answer>(call: Promise<Res>): Promise<Awaited<ReturnType<Res['json']>>> {
  const res = await call
  if (!res.ok) throw new Error(`Expected the call to work, but got ${res.status}: ${await res.text()}`)

  return (await res.json()) as Awaited<ReturnType<Res['json']>>
}

/** Waits for a call and checks that it was refused with this status code. */
export async function refused(call: Promise<Pick<Answer, 'status'>>, status: number) {
  expect((await call).status).toBe(status)
}

const png = await sharp({ create: { width: 40, height: 30, channels: 3, background: '#c33' } })
  .png()
  .toBuffer()

/** A small real picture, as a fresh file for every upload. */
export const image = () => new File([new Uint8Array(png)], 'ref.png', { type: 'image/png' })
