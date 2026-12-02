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
  const looked = await call(200, '/admin/settings', { method: 'PUT', json: { ...settings, heroTitle: 'Hello', look: { ...settings.look, scheme: 'nonsense', colours: 'custom', dark: { background: '#101010', surface: 'nonsense' }, accentDark: '#ABCDEF', buttons: 'match', veil: 500 } } })
  assert.deepEqual(
    [looked.look.scheme, looked.look.colours, looked.look.dark, looked.look.light.surface, looked.look.accentDark, looked.look.buttons, looked.look.veil, looked.heroTitle],
    ['auto', 'custom', { background: '#101010', surface: '#1e1a23', ink: '#f2edf5' }, '#ffffff', '#abcdef', 'match', 95, 'Hello'],
  )
  // One background picture per mode; removing one leaves the other alone.
  const upload = () => {
    const form = new FormData()
    form.append('images', image())
    return form
  }
  const withBackdrop = await call(201, '/admin/background', { form: upload() })
  assert.match(withBackdrop.look.backgroundImage, /^[a-f0-9]{16}$/)
  assert.equal(withBackdrop.look.colours, 'custom')
  const withBoth = await call(201, '/admin/background?mode=dark', { form: upload() })
  assert.match(withBoth.look.backgroundImageDark, /^[a-f0-9]{16}$/)
  assert.equal(withBoth.look.backgroundImage, withBackdrop.look.backgroundImage)
  await call(200, `/public/background/${withBackdrop.look.backgroundImage}`)
  await call(200, `/public/background/${withBoth.look.backgroundImageDark}`)
  const withoutLight = await call(200, '/admin/background', { method: 'DELETE' })
  assert.deepEqual([withoutLight.look.backgroundImage, withoutLight.look.backgroundImageDark], ['', withBoth.look.backgroundImageDark])
  await call(404, `/public/background/${withBackdrop.look.backgroundImage}`)
  await call(200, `/public/background/${withBoth.look.backgroundImageDark}`)
  assert.equal((await call(200, '/admin/background?mode=dark', { method: 'DELETE' })).look.backgroundImageDark, '')
  // The app icon: stored as a PNG, kept when a background or the settings change, gone when removed.
  const withIcon = await call(201, '/admin/icon', { form: upload() })
  assert.match(withIcon.look.icon, /^[a-f0-9]{16}$/)
  await call(201, '/admin/background', { form: upload() })
  await call(200, `/public/icon/${withIcon.look.icon}`)
  assert.equal((await call(200, '/admin/settings', { method: 'PUT', json: { ...withIcon, look: { ...withIcon.look, icon: '' } } })).look.icon, withIcon.look.icon)
  assert.equal((await call(200, '/admin/background', { method: 'DELETE' })).look.icon, withIcon.look.icon)
  assert.equal((await call(200, '/admin/icon', { method: 'DELETE' })).look.icon, '')
  await call(404, `/public/icon/${withIcon.look.icon}`)
  const zip = new Uint8Array(await call(200, '/admin/export'))
  assert.equal(String.fromCharCode(zip[0], zip[1]), 'PK')
  assert.ok(zip.length > 10_000)

  // Slots, extras and terms on the request form.
  const deal = await call(200, '/admin/settings', { method: 'PUT', json: { ...looked, terms: 'No refunds after the sketch.', depositPercent: 50, revisionRounds: 1 } })
  assert.deepEqual([deal.depositPercent, deal.revisionRounds, deal.slots], [50, 1, 0])
  const limited = await call(201, '/admin/types', { json: { name: 'Portrait', description: '', price: 4000, slots: 1 } })
  const portrait = limited.find((t: any) => t.name === 'Portrait')
  assert.deepEqual([portrait.slots, portrait.slotsLeft], [1, 1])
  const extras = await call(201, '/admin/addons', { json: { name: 'Extra character', price: 1000, multiple: true } })
  const commercial = await call(201, '/admin/addons', { json: { name: 'Commercial use', percent: 50 } })
  assert.equal(commercial.length, 2)
  const order = () => {
    const form = new FormData()
    form.set('name', 'Robin Example')
    form.set('contact', 'robin@example.com')
    form.set('description', 'Two characters, for my shop.')
    form.set('typeId', String(portrait.id))
    form.set('addons', JSON.stringify({ [extras[0].id]: 2, [commercial[1].id]: 7, 999: 1 }))
    return form
  }
  await call(400, '/public/requests', { form: order() })
  const accepting = order()
  accepting.set('terms', '1')
  const second = (await call(201, '/public/requests', { form: accepting })).code as string
  await call(403, '/public/requests', { form: accepting })
  const nowFull = await call(200, '/public/site')
  assert.deepEqual([nowFull.full, nowFull.types.find((t: any) => t.name === 'Portrait').slotsLeft, nowFull.addons.length], [false, 0, 2])
  const badge = Buffer.from(await call(200, '/public/badge.svg')).toString()
  // The other types have no limit, so the site as a whole is still open.
  assert.match(badge, /commissions: open</)

  // The estimate is worked out by the server; the accepted terms are kept; the deposit follows the price.
  const secondId = (await call(200, '/admin/commissions')).commissions[0].id as number
  const ordered = await call(200, `/admin/commissions/${secondId}`)
  assert.deepEqual(ordered.addons, [
    { name: 'Extra character', qty: 2, amount: 2000 },
    { name: 'Commercial use', qty: 1, amount: 2000 },
  ])
  assert.deepEqual([ordered.price, ordered.deposit, ordered.revisions, ordered.termsText], [8000, 4000, 1, 'No refunds after the sketch.'])
  assert.equal((await call(200, `/public/track/${second}`)).deposit, 0)
  await call(200, `/admin/commissions/${secondId}`, { method: 'PATCH', json: { status: 'queued', deposit: 1500 } })
  const waiting = await call(200, `/public/track/${second}`)
  assert.deepEqual([waiting.deposit, waiting.termsText, waiting.payments.length], [1500, 'No refunds after the sketch.', 0])

  // Asking for approval: the client answers once, and asking for changes uses up a round.
  const sketch = new FormData()
  sketch.set('message', 'Here is the sketch.')
  sketch.set('approval', '1')
  const asked = await call(201, `/admin/commissions/${secondId}/updates`, { form: sketch })
  assert.equal(asked.updates[0].approval, 'pending')
  const askedId = asked.updates[0].id as number
  await call(400, `/public/track/${second}/updates/${askedId}/approval`, { json: { decision: 'changes', message: '' } })
  const answered = await call(200, `/public/track/${second}/updates/${askedId}/approval`, { json: { decision: 'changes', message: 'Please make the ears bigger.' } })
  assert.deepEqual([answered.revisionsUsed, answered.updates.length, answered.updates[1].approval], [1, 2, 'changes'])
  await call(400, `/public/track/${second}/updates/${askedId}/approval`, { json: { decision: 'approved' } })

  // Live updates: the pulse stays the same until something happens, on both sides.
  const quiet = (await call(200, `/public/track/${second}/pulse`)).pulse as string
  assert.equal((await call(200, `/public/track/${second}/pulse`)).pulse, quiet)
  assert.equal((await call(200, `/admin/commissions/${secondId}/pulse`)).pulse, quiet)
  const ping = new FormData()
  ping.set('message', 'Thank you!')
  await call(201, `/public/track/${second}/messages`, { form: ping })
  assert.notEqual((await call(200, `/admin/commissions/${secondId}/pulse`)).pulse, quiet)
  assert.equal((await call(200, '/admin/commissions')).commissions[0].clientUnread, 2)

  // Income records and receipts.
  await call(201, `/admin/commissions/${secondId}/payments`, { json: { amount: 1500, method: 'Cash', note: '=1+1', paidAt: '2026-03-02' } })
  const income = await call(200, '/admin/income?year=2026')
  assert.deepEqual([income.total, income.count, income.months[2].total, income.clients[0].name], [1500, 1, 1500, 'Robin Example'])
  const sheet = Buffer.from(await call(200, '/admin/income/export?year=2026')).toString()
  assert.match(sheet, /"2026-03-02","Robin Example"/)
  assert.match(sheet, /"'=1\+1"/)
  assert.equal((await call(200, '/admin/receipt-note', { method: 'PUT', json: { note: 'Tax no. 12/345' } })).note, 'Tax no. 12/345')
  const receipt = await call(200, `/public/track/${second}`)
  assert.deepEqual([receipt.payments[0].amount, receipt.receiptNote], [1500, 'Tax no. 12/345'])
  assert.equal((await call(200, '/public/site')).settings.receiptNote, undefined)

  // The waitlist needs email, which is not set up here; a Discord address that is not one is refused.
  await call(404, '/public/waitlist', { json: { email: 'fan@example.com' } })
  assert.deepEqual(await call(200, '/admin/waitlist'), [])
  await call(400, '/admin/waitlist/notify', { method: 'POST' })
  await call(400, '/admin/connections/discord', { method: 'PUT', json: { url: 'https://example.com/api/webhooks/1/abc' } })
  await call(200, `/admin/commissions/${secondId}`, { method: 'DELETE' })
  assert.equal((await call(200, '/public/site')).types.find((t: any) => t.name === 'Portrait').slotsLeft, 1)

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
