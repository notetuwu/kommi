// Starts the server on an empty database and walks through the main flows over HTTP.
//   npm test
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import sharp from 'sharp'

const PORT = 18000 + Math.floor(Math.random() * 2000)
const BASE = `http://127.0.0.1:${PORT}`
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'commissions-smoke-'))
const server = spawn(process.execPath, ['--import', 'tsx', 'server/index.ts'], {
  env: { ...process.env, PORT: String(PORT), DATA_DIR: dataDir, NODE_ENV: 'development', CONFIG_DIR: path.join(dataDir, 'config'), ADMIN_PASSWORD_HASH: '', SMTP_HOST: '', PAYPAL_CLIENT_ID: '', TURNSTILE_SITE_KEY: '' },
  stdio: ['ignore', 'inherit', 'inherit'],
})

const OWNER_PASSWORD = 'correct horse battery'
let cookie = ''
let steps = 0

interface Options {
  method?: string
  json?: unknown
  form?: FormData
  raw?: Uint8Array
  origin?: boolean
}

/** Calls the API and checks the status code. Returns the parsed body (or the response for downloads). */
async function call(expected: number, url: string, o: Options = {}): Promise<any> {
  const headers: Record<string, string> = { cookie }
  if (o.origin !== false) headers.origin = BASE
  let body: RequestInit['body']
  if (o.json !== undefined) {
    headers['content-type'] = 'application/json'
    body = JSON.stringify(o.json)
  } else if (o.form) body = o.form
  else if (o.raw) {
    headers['content-type'] = 'application/octet-stream'
    body = o.raw
  }
  const method = o.method ?? (body ? 'POST' : 'GET')
  if (method !== 'GET' && !body) {
    headers['content-type'] = 'application/json'
    body = '{}'
  }
  const res = await fetch(`${BASE}/api${url}`, { method, headers, body })
  const setCookie = res.headers.get('set-cookie')
  if (setCookie) cookie = setCookie.split(';')[0]
  const type = res.headers.get('content-type') ?? ''
  const data = type.includes('json') ? await res.json() : await res.arrayBuffer()
  assert.equal(res.status, expected, `${method} ${url} -> ${res.status} ${type.includes('json') ? JSON.stringify(data) : ''}`)
  steps++
  return data
}

async function waitForServer() {
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`${BASE}/api/public/site`)).ok) return
    } catch {
      // Not up yet.
    }
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error('The server did not start.')
}

async function run() {
  await waitForServer()
  const png = await sharp({ create: { width: 40, height: 30, channels: 3, background: '#c33' } }).png().toBuffer()
  const image = () => new File([new Uint8Array(png)], 'ref.png', { type: 'image/png' })

  // First run: the setup page creates the owner account.
  assert.equal((await call(200, '/public/site')).needsSetup, true)
  await call(403, '/public/setup/check', { json: { code: 'wrong' } })
  await call(200, '/public/setup/check', { json: { code: 'dev' } })
  await call(201, '/public/setup', { json: { code: 'dev', username: 'owner', password: OWNER_PASSWORD, artistName: 'Smoke Artist', currency: 'EUR', accent: '#3f8f6b' } })
  await call(404, '/public/setup', { json: { code: 'dev', username: 'thief', password: OWNER_PASSWORD, artistName: 'x' } })
  assert.equal((await call(200, '/admin/me')).username, 'owner')
  await call(200, '/admin/logout', { method: 'POST' })

  // Public pages and the request form.
  const site = await call(200, '/public/site')
  assert.equal(site.needsSetup, false)
  assert.equal(site.settings.artistName, 'Smoke Artist')
  assert.equal(site.settings.currency, 'EUR')
  const request = new FormData()
  request.set('name', 'Alex Example')
  request.set('contact', 'alex@example.com')
  request.set('description', 'A portrait of my cat, please.')
  request.append('images', image())
  await call(403, '/public/requests', { form: request, origin: false })
  const { code } = await call(201, '/public/requests', { form: request })
  assert.match(code, /^[a-z0-9]{12}$/)
  assert.equal((await call(200, `/public/track/${code}`)).status, 'requested')
  await call(404, '/public/track/aaaaaaaaaaaa')
  const reply = new FormData()
  reply.set('message', 'One more thing: blue background.')
  assert.equal((await call(201, `/public/track/${code}/messages`, { form: reply })).updates.length, 1)
  assert.equal((await call(200, '/public/lookup', { json: { contact: 'alex@example.com' } })).sent, false)

  // Logging in.
  await call(401, '/admin/commissions')
  await call(401, '/admin/login', { json: { username: 'owner', password: 'wrong' } })
  await call(200, '/admin/login', { json: { username: 'owner', password: OWNER_PASSWORD } })
  assert.equal((await call(200, '/admin/me')).isOwner, true)

  // Working on the commission.
  const overview = await call(200, '/admin/commissions')
  assert.equal(overview.commissions.length, 1)
  const id = overview.commissions[0].id as number
  const detail = await call(200, `/admin/commissions/${id}`)
  assert.equal(detail.attachments.length, 1)
  assert.equal(detail.updates[0].author, 'client')
  await call(200, `/admin/attachments/${detail.attachments[0].id}?size=thumb`)
  await call(200, `/admin/attachments/${detail.attachments[0].id}?download=1`)
  assert.equal((await call(200, `/admin/commissions/${id}`, { method: 'PATCH', json: { status: 'in_progress', price: 5000, holdFiles: true } })).price, 5000)
  const update = new FormData()
  update.set('message', 'Sketch is done.')
  update.set('watermark', '1')
  update.append('images', image())
  const withUpdate = await call(201, `/admin/commissions/${id}/updates`, { form: update })
  const preview = withUpdate.updates[0].images[0].id as number
  await call(200, `/admin/update-images/${preview}`)
  await call(200, `/public/track/${code}/update-images/${preview}?size=thumb`)
  const withFile = await call(201, `/admin/commissions/${id}/files?name=final.zip`, { raw: new Uint8Array([1, 2, 3, 4]) })
  const fileId = withFile.files[0].id as number
  await call(403, `/public/track/${code}/files/${fileId}`)
  const paid = await call(201, `/admin/commissions/${id}/payments`, { json: { amount: 5000, method: 'Cash', note: '', paidAt: '2026-01-05' } })
  assert.equal(paid.paid, 5000)
  assert.equal((await call(200, `/public/track/${code}/files/${fileId}`)).byteLength, 4)
  await call(200, `/admin/files/${fileId}`)
  await call(200, `/admin/commissions/${id}/payments/${paid.payments[0].id}`, { method: 'DELETE' })
  const linked = await call(200, `/admin/commissions/${id}/client`, { json: {} })
  assert.equal((await call(200, `/public/client/${linked.client.token}`)).commissions.length, 1)
  await call(200, `/admin/commissions/${id}/client`, { method: 'DELETE' })
  await call(200, `/admin/commissions/${id}`, { method: 'PATCH', json: { status: 'completed' } })
  await call(201, `/public/track/${code}/review`, { json: { body: 'Lovely work!', rating: 5 } })

  // Settings, types, gallery, reviews.
  const settings = await call(200, '/admin/settings', { method: 'PUT', json: { ...site.settings, artistName: 'Smoke Test', paypalMe: 'https://paypal.me/smoke' } })
  assert.equal(settings.paypalMe, 'smoke')
  const types = await call(201, '/admin/types', { json: { name: 'Bust', description: '', price: 3000 } })
  await call(200, `/admin/types/${types[0].id}`, { method: 'PATCH', json: { name: 'Bust', description: 'Head and shoulders', price: 3500 } })
  await call(200, `/admin/types/${types[0].id}`, { method: 'DELETE' })
  const work = new FormData()
  work.set('title', 'Sample')
  work.append('images', image())
  const showcase = await call(201, '/admin/works', { form: work })
  await call(200, `/public/works/${showcase.works[0].id}/image`)
  assert.equal(showcase.reviews.length, 1)
  await call(200, `/admin/reviews/${showcase.reviews[0].id}`, { method: 'PATCH', json: { approved: true } })
  await call(200, `/admin/works/${showcase.works[0].id}`, { method: 'DELETE' })
  assert.equal((await call(200, '/public/site')).reviews.length, 1)

  // Appearance: colours are validated, the background picture is stored, and everything can be downloaded.
  const looked = await call(200, '/admin/settings', { method: 'PUT', json: { ...settings, heroTitle: 'Hello', look: { ...settings.look, scheme: 'custom', background: '#101010', surface: 'nonsense', veil: 500 } } })
  assert.deepEqual([looked.look.scheme, looked.look.background, looked.look.surface, looked.look.veil, looked.heroTitle], ['custom', '#101010', '#ffffff', 95, 'Hello'])
  const backdrop = new FormData()
  backdrop.append('images', image())
  const withBackdrop = await call(201, '/admin/background', { form: backdrop })
  assert.match(withBackdrop.look.backgroundImage, /^[a-f0-9]{16}$/)
  assert.equal(withBackdrop.look.scheme, 'custom')
  await call(200, `/public/background/${withBackdrop.look.backgroundImage}`)
  assert.equal((await call(200, '/admin/background', { method: 'DELETE' })).look.backgroundImage, '')
  await call(404, `/public/background/${withBackdrop.look.backgroundImage}`)
  const zip = new Uint8Array(await call(200, '/admin/export'))
  assert.equal(String.fromCharCode(zip[0], zip[1]), 'PK')
  assert.ok(zip.length > 10_000)

  // Spam tools and email texts.
  const blocks = await call(201, '/admin/blocks', { json: { value: 'spam@example.com' } })
  await call(200, `/admin/blocks/${blocks[0].id}`, { method: 'DELETE' })
  await call(200, `/admin/commissions/${id}/block`, { method: 'POST' })
  assert.deepEqual(await call(200, '/admin/emails'), {})
  await call(200, '/admin/emails', { method: 'PUT', json: { update: { subject: 'News', body: 'Hi {name}' } } })
  assert.equal((await call(200, '/admin/commissions/bulk-delete', { json: { ids: [id] } })).deleted, 1)

  // Connections: nothing is set up, bad keys are refused, and only the owner may change them.
  const connections = await call(200, '/admin/connections')
  assert.deepEqual([connections.email.on, connections.paypal.on, connections.captcha.on], [false, false, false])
  await call(400, '/admin/connections/email', { method: 'PUT', json: { provider: 'smtp', host: '', port: 587, from: 'a@example.com', notify: 'a@example.com' } })
  await call(400, '/admin/connections/email', { method: 'PUT', json: { provider: 'smtp', host: '127.0.0.1', port: 9, from: 'a@example.com', notify: 'a@example.com' } })
  await call(400, '/admin/connections/paypal', { method: 'PUT', json: { clientId: '', secret: '' } })
  await call(200, '/admin/connections/email', { method: 'DELETE' })
  await call(200, '/admin/password', { json: { current: OWNER_PASSWORD, next: OWNER_PASSWORD + '!' } })

  // A second account, two-step login, logging out.
  const invited = await call(201, '/admin/users', { json: { username: 'helper' } })
  assert.equal((await call(200, `/public/invite/${invited.inviteToken}`)).username, 'helper')
  await call(200, `/public/invite/${invited.inviteToken}`, { json: { password: 'a long enough password' } })
  assert.ok((await call(200, '/admin/2fa/setup', { method: 'POST' })).secret)
  await call(200, '/admin/logout', { method: 'POST' })
  await call(401, '/admin/me')
  await call(200, '/admin/login', { json: { username: 'helper', password: 'a long enough password' } })
  assert.equal((await call(200, '/admin/me')).isOwner, false)
  await call(403, '/admin/connections/email', { method: 'DELETE' })
}

let failed = false
try {
  await run()
  console.log(`\nSmoke test passed (${steps} requests).`)
} catch (err) {
  failed = true
  console.error('\nSmoke test FAILED:', err)
} finally {
  server.kill()
  await new Promise((r) => setTimeout(r, 300))
  fs.rmSync(dataDir, { recursive: true, force: true })
}
process.exit(failed ? 1 : 0)
