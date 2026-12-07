import { describe, expect, it } from 'vitest'
import { ok, refused, startSite } from './helpers'

const site = await startSite({ email: true })

describe('the waitlist', () => {
  const visitor = site.browser()
  const artist = site.browser()
  const entries = () => ok(artist.api.admin.waitlist.$get())

  it('is closed to people who are not logged in', async () => {
    await refused(visitor.api.admin.waitlist.$get(), 401)
  })

  it('starts empty', async () => {
    await artist.login()
    expect(await entries()).toEqual([])
  })

  it('refuses something that is not an email address', async () => {
    const res = await visitor.api.public.waitlist.$post({ json: { email: 'not an address' } })
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'Please enter your email address.' })
  })

  it('takes an address once, however often it is sent', async () => {
    for (const email of ['Fan@Example.com', ' fan@example.com '])
      await ok(visitor.api.public.waitlist.$post({ json: { email } }))

    const list = await entries()
    expect(list.map((entry) => entry.email)).toEqual(['fan@example.com'])
    expect(list[0].notifiedAt).toBeNull()
  })

  it('pretends to accept a bot and stores nothing', async () => {
    await ok(visitor.api.public.waitlist.$post({ json: { email: 'bot@example.com', website: 'https://spam.example' } }))
    expect(await entries()).toHaveLength(1)
  })

  it('answers the same for a leave link that does not exist', async () => {
    const answer = await ok(visitor.api.public.waitlist.leave[':token'].$post({ param: { token: 'no-such-token' } }))
    expect(answer).toEqual({ ok: true })
    expect(await entries()).toHaveLength(1)
  })

  it('lets the artist remove an address', async () => {
    const [entry] = await entries()
    expect(await ok(artist.api.admin.waitlist[':id'].$delete({ param: { id: String(entry.id) } }))).toEqual([])
  })

  it('will not email an empty list', async () => {
    await refused(artist.api.admin.waitlist.notify.$post(), 400)
  })

  it('seems to take a blocked sender, but never puts them on it', async () => {
    await ok(artist.api.admin.blocks.$post({ json: { value: 'pest@example.com' } }))
    await ok(visitor.api.public.waitlist.$post({ json: { email: 'pest@example.com' } }))
    expect(await entries()).toEqual([])
  })
})
