import { describe, expect, it } from 'vitest'
import { image, OWNER, ok, refused, startSite } from './helpers'

const site = await startSite()

describe('first run', () => {
  const visitor = site.browser()

  it('asks for the setup code before anything else', async () => {
    expect((await ok(visitor.api.public.site.$get())).needsSetup).toBe(true)
    await refused(visitor.api.public.setup.check.$post({ json: { code: 'wrong' } }), 403)
    await ok(visitor.api.public.setup.check.$post({ json: { code: 'dev' } }))
  })

  it('creates the owner account once', async () => {
    const setup = { code: 'dev', ...OWNER, artistName: 'Smoke Artist', currency: 'EUR', accent: '#3f8f6b' }

    await ok(visitor.api.public.setup.$post({ json: setup }))
    await refused(visitor.api.public.setup.$post({ json: { ...setup, username: 'thief' } }), 404)
    expect((await ok(visitor.api.admin.me.$get())).username).toBe('owner')
    await ok(visitor.api.admin.logout.$post())
    const page = await ok(visitor.api.public.site.$get())

    expect([page.needsSetup, page.settings.artistName, page.settings.currency]).toEqual([false, 'Smoke Artist', 'EUR'])
  })
})

describe('a request', () => {
  const client = site.browser()
  const request = {
    name: 'Alex Example',
    contact: 'alex@example.com',
    description: 'A portrait of my cat, please.',
    images: [image()],
  }

  let code = ''

  it('is refused when it comes from another website', async () => {
    const form = new FormData()
    form.set('name', 'Alex Example')
    const res = await site
      .browser()
      .fetch('/public/requests', { method: 'POST', body: form, headers: { origin: 'https://evil.example' } })
    expect(res.status).toBe(403)
  })

  it('gets a tracking code', async () => {
    const answer = await ok(client.api.public.requests.$post({ form: request }))

    code = 'code' in answer ? answer.code : ''
    expect(code).toMatch(/^[a-z0-9]{12}$/)
    expect((await ok(client.api.public.track[':code'].$get({ param: { code } }))).status).toBe('requested')
    await refused(client.api.public.track[':code'].$get({ param: { code: 'aaaaaaaaaaaa' } }), 404)
  })

  it('says what is missing', async () => {
    const res = await client.api.public.requests.$post({ form: { ...request, description: 'short' } })
    expect(await res.json()).toEqual({ error: 'Please describe what you would like in a little more detail.' })
  })

  it('lets the client write back', async () => {
    const answer = await ok(
      client.api.public.track[':code'].messages.$post({
        param: { code },
        form: { message: 'One more thing: blue background.' },
      }),
    )

    expect(answer.updates).toHaveLength(1)
  })

  it('cannot look anything up while email is not connected', async () => {
    expect((await ok(client.api.public.lookup.$post({ json: { contact: 'alex@example.com' } }))).sent).toBe(false)
  })
})

describe('logging in', () => {
  const artist = site.browser()

  it('needs the right password', async () => {
    await refused(artist.api.admin.commissions.$get(), 401)
    await refused(artist.api.admin.login.$post({ json: { ...OWNER, password: 'wrong' } }), 401)
    await ok(artist.api.admin.login.$post({ json: OWNER }))
    expect((await ok(artist.api.admin.me.$get())).isOwner).toBe(true)
  })

  it('shows the request with its picture and the reply', async () => {
    const overview = await ok(artist.api.admin.commissions.$get())

    expect(overview.commissions).toHaveLength(1)
    const detail = await ok(
      artist.api.admin.commissions[':id'].$get({ param: { id: String(overview.commissions[0].id) } }),
    )

    expect(detail.attachments).toHaveLength(1)
    expect(detail.updates[0].author).toBe('client')
  })
})
