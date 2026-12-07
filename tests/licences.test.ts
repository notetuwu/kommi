import { describe, expect, it } from 'vitest'
import { ok, refused, startSite } from './helpers'

const site = await startSite()
const { artist, client, code, id } = await site.withRequest()
const { admin } = artist.api
const open = client.api.public
const one = admin.commissions[':id']
const track = () => ok(open.track[':code'].$get({ param: { code } }))
const pick = (licenceId: number | null) => ok(one.licence.$put({ param: { id }, json: { licenceId } }))
const page = (rights: string) => open.rights[':code'].$get({ param: { code: rights } })
const [personal] = await ok(admin.licences.$post({ json: { name: 'Personal', body: 'Not for sale.' } }))
let rights = ''

describe('usage rights', () => {
  it('count once the piece is finished and paid', async () => {
    rights = (await pick(personal.id)).licence?.code ?? ''
    await refused(page(rights), 404)
    expect((await track()).rights).toBeNull()
    await ok(one.$patch({ param: { id }, json: { status: 'completed', price: 5000 } }))
    await refused(page(rights), 404)
    const payment = { amount: 5000, method: 'Cash', note: '', paidAt: '2026-03-02' }

    await ok(one.payments.$post({ param: { id }, json: payment }))
    expect((await track()).rights?.code).toBe(rights)
    expect((await ok(page(rights))).body).toBe('Not for sale.')
  })

  it('name the client only if they agree', async () => {
    expect(JSON.stringify(await ok(page(rights)))).not.toContain('Alex')
    const names = (show: boolean) => ok(open.track[':code'].rights.$post({ param: { code }, json: { show } }))

    await names(true)
    const shown = await ok(page(rights))

    expect([shown.clientName, shown.title]).toEqual(['Alex', 'Commission for Alex Example'])
    await names(false)
    expect((await ok(page(rights))).clientName).toBeNull()
  })

  it('stay as granted when the licence is changed or deleted', async () => {
    const param = { id: String(personal.id) }
    await ok(admin.licences[':id'].$patch({ param, json: { name: 'Personal', body: 'Something else.' } }))
    await ok(admin.licences[':id'].$delete({ param }))
    expect((await ok(page(rights))).body).toBe('Not for sale.')
  })

  it('end when the artist takes them away', async () => {
    await pick(null)
    await refused(page(rights), 404)
    await refused(open.track[':code'].rights.$post({ param: { code }, json: { show: true } }), 400)
    await refused(client.api.admin.licences.$get(), 401)
  })
})
