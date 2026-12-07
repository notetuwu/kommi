import { describe, expect, it } from 'vitest'
import { OWNER, ok, refused, startSite } from './helpers'

const site = await startSite()
const { artist, id } = await site.withRequest()
const { admin } = artist.api

describe('spam tools and email texts', () => {
  it('blocks and unblocks a sender', async () => {
    const [block] = await ok(admin.blocks.$post({ json: { value: 'spam@example.com' } }))
    expect(await ok(admin.blocks[':id'].$delete({ param: { id: String(block.id) } }))).toEqual([])
    await ok(admin.commissions[':id'].block.$post({ param: { id } }))
    expect(await ok(admin.blocks.$get())).not.toEqual([])
  })

  it('keeps only email texts that were really changed', async () => {
    expect(await ok(admin.emails.$get())).toEqual({})
    const saved = await ok(admin.emails.$put({ json: { update: { subject: 'News', body: 'Hi {name}' } } }))
    expect(saved.update).toEqual({ subject: 'News', body: 'Hi {name}' })
  })

  it('deletes several commissions at once', async () => {
    expect((await ok(admin.commissions['bulk-delete'].$post({ json: { ids: [Number(id)] } }))).deleted).toBe(1)
    await refused(admin.commissions['bulk-delete'].$post({ json: { ids: [] } }), 400)
  })
})

describe('connections', () => {
  it('start switched off, and refuse keys that do not work', async () => {
    const connections = await ok(admin.connections.$get())

    expect([connections.email.on, connections.paypal.on, connections.captcha.on]).toEqual([false, false, false])

    const email = {
      provider: 'smtp' as const,
      port: 587,
      user: '',
      secret: '',
      from: 'a@example.com',
      notify: 'a@example.com',
    }

    await refused(admin.connections.email.$put({ json: { ...email, host: '' } }), 400)
    await refused(admin.connections.email.$put({ json: { ...email, host: '127.0.0.1', port: 9 } }), 400)
    await refused(admin.connections.paypal.$put({ json: { clientId: '', secret: '' } }), 400)
    await refused(admin.connections.discord.$put({ json: { url: 'https://example.com/api/webhooks/1/abc' } }), 400)
    await ok(admin.connections[':name'].$delete({ param: { name: 'email' } }))
  })

  it('leave the waitlist off while email is not connected', async () => {
    await refused(artist.api.public.waitlist.$post({ json: { email: 'fan@example.com' } }), 404)
    expect(await ok(admin.waitlist.$get())).toEqual([])
    await refused(admin.waitlist.notify.$post(), 400)
  })
})

describe('accounts', () => {
  const helper = site.browser()
  const password = 'a long enough password'

  it('changes the password', async () => {
    await refused(admin.password.$post({ json: { current: 'wrong', next: `${OWNER.password}!` } }), 400)
    await ok(admin.password.$post({ json: { current: OWNER.password, next: `${OWNER.password}!` } }))
  })

  it('invites a second person, who chooses their own password', async () => {
    const { inviteToken } = await ok(admin.users.$post({ json: { username: 'helper' } }))
    const invite = helper.api.public.invite[':token']

    expect((await ok(invite.$get({ param: { token: inviteToken } }))).username).toBe('helper')
    await refused(invite.$post({ param: { token: inviteToken }, json: { password: 'short' } }), 400)
    await ok(invite.$post({ param: { token: inviteToken }, json: { password } }))
  })

  it('starts two-step login and logs out', async () => {
    expect((await ok(admin['2fa'].setup.$post())).secret).toBeTruthy()
    await ok(admin.logout.$post())
    await refused(admin.me.$get(), 401)
  })

  it('keeps connections for the owner only', async () => {
    await ok(helper.api.admin.login.$post({ json: { username: 'helper', password } }))
    expect((await ok(helper.api.admin.me.$get())).isOwner).toBe(false)
    await refused(helper.api.admin.connections[':name'].$delete({ param: { name: 'email' } }), 403)
  })

  it('lets an owner make someone else an owner, and take it back', async () => {
    const owner = site.browser()

    await ok(owner.api.admin.login.$post({ json: { ...OWNER, password: `${OWNER.password}!` } }))
    const list = await ok(owner.api.admin.users.$get())
    const param = { id: String(list.find((a) => a.username === 'helper')?.id) }
    const mine = { id: String(list.find((a) => a.you)?.id) }
    const role = owner.api.admin.users[':id'].owner

    await refused(helper.api.admin.users[':id'].owner.$put({ param }), 403)
    await refused(role.$delete({ param: mine }), 400)

    await ok(role.$put({ param }))
    expect((await ok(helper.api.admin.me.$get())).isOwner).toBe(true)
    await ok(helper.api.admin.connections[':name'].$delete({ param: { name: 'email' } }))
    await refused(owner.api.admin.users[':id'].$delete({ param }), 400)

    await ok(role.$delete({ param }))
    await refused(helper.api.admin.connections[':name'].$delete({ param: { name: 'email' } }), 403)
  })
})
