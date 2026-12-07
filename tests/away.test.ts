import { describe, expect, it } from 'vitest'
import type { AwayInput } from '../shared/schemas/away'
import { addDays } from '../shared/types'
import { ok, refused, startSite } from './helpers'

const site = await startSite()
const { artist, client, id } = await site.withRequest()
const { admin } = artist.api
const open = client.api.public
const one = admin.commissions[':id']
const today = new Date().toISOString().slice(0, 10)
const day = (offset: number) => addDays(today, offset)
const away = (change: Partial<AwayInput> = {}): AwayInput => ({
  from: today,
  to: day(6),
  message: 'On holiday',
  requests: false,
  shift: [],
  tell: false,
  ...change,
})

const start = (change?: Partial<AwayInput>) => admin.away.$post({ json: away(change) })
const ask = () =>
  open.requests.$post({ form: { name: 'Sam', contact: 'sam@example.com', description: 'A dog, please.' } })
const due = async (commission: string) => (await ok(one.$get({ param: { id: commission } }))).dueDate

describe('away mode', () => {
  it('refuses odd dates and strangers', async () => {
    await refused(start({ to: day(-1) }), 400)
    await refused(start({ from: day(-5), to: day(-2) }), 400)
    await refused(start({ to: day(900) }), 400)
    await refused(client.api.admin.away.$post({ json: away() }), 401)
  })

  it('moves only the due dates that were picked, and only once', async () => {
    await ok(one.$patch({ param: { id }, json: { status: 'queued', dueDate: day(10) } }))
    const other = String(
      (await ok(admin.commissions.$post({ json: { clientName: 'B', status: 'queued', dueDate: day(3) } }))).id,
    )

    await ok(start({ shift: [Number(id)] }))
    expect([await due(id), await due(other)]).toEqual([day(17), day(3)])
    await refused(start({ shift: [Number(id)] }), 400)
    expect(await due(id)).toBe(day(17))
  })

  it('tells visitors and takes no requests', async () => {
    const page = await ok(open.site.$get())
    expect([page.away?.message, page.taking, page.settings.open]).toEqual(['On holiday', false, true])
    await refused(ask(), 403)
    expect(await (await open['badge.svg'].$get()).text()).toMatch(/commissions: closed</)
  })

  it('opens again when it ends, or has not started yet', async () => {
    await ok(admin.away.$delete())
    expect((await ok(open.site.$get())).away).toBeNull()
    await ok(start({ from: day(2) }))
    const page = await ok(open.site.$get())

    expect([page.away?.from, page.taking]).toEqual([day(2), true])
    await ok(ask())
    await ok(admin.away.$delete())
  })

  it('can keep taking requests', async () => {
    await ok(start({ requests: true }))
    expect((await ok(open.site.$get())).taking).toBe(true)
  })
})
