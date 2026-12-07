import { describe, expect, it } from 'vitest'
import { ok, refused, startSite } from './helpers'

const site = await startSite()
const artist = site.browser()
const client = site.browser()

await artist.login()
const { admin } = artist.api
const open = client.api.public
const order = (extra: { terms?: string } = {}, addons = '{}') => ({
  name: 'Robin Example',
  contact: 'robin@example.com',
  description: 'Two characters, for my shop.',
  typeId: portraitId,
  addons,
  ...extra,
})

let portraitId = ''
let code = ''
let id = ''

describe('slots, extras and terms', () => {
  it('sets up a type with one slot, two extras and terms', async () => {
    const current = (await ok(open.site.$get())).settings
    const deal = await ok(
      admin.settings.$put({
        json: { ...current, terms: 'No refunds after the sketch.', depositPercent: 50, revisionRounds: 1 },
      }),
    )

    expect([deal.depositPercent, deal.revisionRounds, deal.slots]).toEqual([50, 1, 0])
    const portrait = (
      await ok(admin.types.$post({ json: { name: 'Portrait', description: '', price: 4000, slots: 1 } }))
    ).find((type) => type.name === 'Portrait')

    expect([portrait?.slots, portrait?.slotsLeft]).toEqual([1, 1])
    portraitId = String(portrait?.id)
    await ok(admin.addons.$post({ json: { name: 'Extra character', price: 1000, multiple: true } }))
    expect(await ok(admin.addons.$post({ json: { name: 'Commercial use', percent: 50 } }))).toHaveLength(2)
  })

  it('needs the terms accepted, then fills the slot', async () => {
    const [character, commercial] = await ok(admin.addons.$get())
    // Two extra characters, commercial use (never more than one), and an extra that does not exist.
    const picked = JSON.stringify({ [character.id]: 2, [commercial.id]: 7, 999: 1 })

    await refused(open.requests.$post({ form: order({}, picked) }), 400)
    const answer = await ok(open.requests.$post({ form: order({ terms: '1' }, picked) }))

    code = 'code' in answer ? answer.code : ''
    await refused(open.requests.$post({ form: order({ terms: '1' }) }), 403)

    const page = await ok(open.site.$get())
    // The other types have no limit, so the site as a whole is still open.
    expect([page.full, page.types.find((type) => type.name === 'Portrait')?.slotsLeft, page.addons.length]).toEqual([
      false,
      0,
      2,
    ])

    expect(await (await open['badge.svg'].$get()).text()).toMatch(/commissions: open</)
  })

  it('works out the price itself and keeps the terms as accepted', async () => {
    id = String((await ok(admin.commissions.$get())).commissions[0].id)
    const ordered = await ok(admin.commissions[':id'].$get({ param: { id } }))
    expect(ordered.addons).toEqual([
      { name: 'Extra character', qty: 2, amount: 2000 },
      { name: 'Commercial use', qty: 1, amount: 2000 },
    ])

    expect([ordered.price, ordered.deposit, ordered.revisions, ordered.termsText]).toEqual([
      8000,
      4000,
      1,
      'No refunds after the sketch.',
    ])
  })

  it('shows the deposit once the request is accepted', async () => {
    const track = () => ok(open.track[':code'].$get({ param: { code } }))

    expect((await track()).deposit).toBe(0)
    await ok(admin.commissions[':id'].$patch({ param: { id }, json: { status: 'queued', deposit: 1500 } }))
    const waiting = await track()
    expect([waiting.deposit, waiting.termsText, waiting.payments.length]).toEqual([
      1500,
      'No refunds after the sketch.',
      0,
    ])
  })
})

describe('approvals and live updates', () => {
  it('lets the client answer once, and counts a round of changes', async () => {
    const asked = await ok(
      admin.commissions[':id'].updates.$post({
        param: { id },
        form: { message: 'Here is the sketch.', approval: '1' },
      }),
    )

    expect(asked.updates[0].approval).toBe('pending')

    const answer = (json: { decision: 'approved' | 'changes'; message?: string }) =>
      open.track[':code'].updates[':updateId'].approval.$post({
        param: { code, updateId: String(asked.updates[0].id) },
        json,
      })

    await refused(answer({ decision: 'changes', message: '' }), 400)
    const answered = await ok(answer({ decision: 'changes', message: 'Please make the ears bigger.' }))

    expect([answered.revisionsUsed, answered.updates.length, answered.updates[1].approval]).toEqual([1, 2, 'changes'])
    await refused(answer({ decision: 'approved' }), 400)
  })

  it('changes the pulse only when something happens', async () => {
    const clientPulse = async () => (await ok(open.track[':code'].pulse.$get({ param: { code } }))).pulse
    const artistPulse = async () => (await ok(admin.commissions[':id'].pulse.$get({ param: { id } }))).pulse
    const quiet = await clientPulse()

    expect([await clientPulse(), await artistPulse()]).toEqual([quiet, quiet])
    await ok(open.track[':code'].messages.$post({ param: { code }, form: { message: 'Thank you!' } }))
    expect(await artistPulse()).not.toBe(quiet)
    expect((await ok(admin.commissions.$get())).commissions[0].clientUnread).toBe(2)
  })
})

describe('income and receipts', () => {
  it('adds up payments and keeps formulas out of the spreadsheet', async () => {
    await ok(
      admin.commissions[':id'].payments.$post({
        param: { id },
        json: { amount: 1500, method: 'Cash', note: '=1+1', paidAt: '2026-03-02' },
      }),
    )

    const income = await ok(admin.income.$get({ query: { year: '2026' } }))
    expect([income.total, income.count, income.months[2].total, income.clients[0].name]).toEqual([
      1500,
      1,
      1500,
      'Robin Example',
    ])

    const sheet = await (await admin.income.export.$get({ query: { year: '2026' } })).text()

    expect(sheet).toMatch(/"2026-03-02","Robin Example"/)
    expect(sheet).toMatch(/"'=1\+1"/)
  })

  it("shows the artist's receipt note to the client only", async () => {
    expect((await ok(admin['receipt-note'].$put({ json: { note: 'Tax no. 12/345' } }))).note).toBe('Tax no. 12/345')
    const receipt = await ok(open.track[':code'].$get({ param: { code } }))
    expect([receipt.payments[0].amount, receipt.receiptNote]).toEqual([1500, 'Tax no. 12/345'])
    expect(JSON.stringify(await ok(open.site.$get()))).not.toContain('Tax no.')
  })

  it('frees the slot when the commission is deleted', async () => {
    await ok(admin.commissions[':id'].$delete({ param: { id } }))
    expect((await ok(open.site.$get())).types.find((type) => type.name === 'Portrait')?.slotsLeft).toBe(1)
  })
})
