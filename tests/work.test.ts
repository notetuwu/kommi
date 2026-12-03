import { describe, expect, it } from 'vitest'
import { toMinutes } from '../src/duration'
import { ok, refused, startSite } from './helpers'

const site = await startSite()
const { artist, client, code, id } = await site.withRequest()
const { admin } = artist.api
const one = admin.commissions[':id']
const detail = () => ok(one.$get({ param: { id } }))
const start = (commission = id) => ok(one.timer.$post({ param: { id: commission } }))

describe('the work timer', () => {
  it('starts and stops', async () => {
    expect((await start()).work[0].seconds).toBeNull()
    expect((await ok(admin.timer.$get())).running?.commissionId).toBe(Number(id))
    await ok(admin.timer.stop.$post())
    expect((await detail()).work[0].seconds).toBeGreaterThan(0)
    expect((await ok(admin.timer.$get())).running).toBeNull()
  })

  it('times one commission at a time', async () => {
    const json = { clientName: 'Sam', status: 'queued' } as const
    const other = String((await ok(admin.commissions.$post({ json }))).id)
    await start()
    await start(other)
    expect((await detail()).work.every((entry) => entry.seconds !== null)).toBe(true)
    expect((await ok(admin.timer.$get())).running?.commissionId).toBe(Number(other))
    await ok(admin.timer.stop.$post())
  })

  it('takes time by hand, corrects it and removes it', async () => {
    const add = (minutes: number) => one.work.$post({ param: { id }, json: { minutes, date: '2026-03-01' } })
    await refused(add(0), 400)
    await refused(add(2000), 400)
    const entry = (await ok(add(90))).work.find((item) => item.seconds === 5400)
    const param = { id, workId: String(entry?.id) }
    const edited = await ok(one.work[':workId'].$patch({ param, json: { minutes: 120 } }))
    expect(edited.work.some((item) => item.seconds === 7200)).toBe(true)
    const before = edited.work.length
    expect((await ok(one.work[':workId'].$delete({ param }))).work).toHaveLength(before - 1)
    await refused(one.work[':workId'].$delete({ param }), 404)
  })

  it('works out what an hour brought in, for finished commissions', async () => {
    for (const entry of (await detail()).work)
      await ok(one.work[':workId'].$delete({ param: { id, workId: String(entry.id) } }))
    await ok(one.work.$post({ param: { id }, json: { minutes: 120, date: '2026-03-01' } }))
    const payment = { amount: 5000, method: 'Cash', note: '', paidAt: '2026-03-02' }
    await ok(one.payments.$post({ param: { id }, json: payment }))
    expect((await ok(admin.commissions.$get())).byHour).toEqual([])
    await ok(one.$patch({ param: { id }, json: { status: 'completed', typeName: 'Sketch' } }))
    expect((await ok(admin.commissions.$get())).byHour).toEqual([
      { name: 'Sketch', count: 1, seconds: 7200, earned: 5000 },
    ])
  })

  it('never shows up on the client side', async () => {
    const page = await ok(client.api.public.track[':code'].$get({ param: { code } }))
    expect(Object.keys(page)).not.toContain('work')
    await refused(client.api.admin.timer.$get(), 401)
  })

  it('reads times the way people write them', () => {
    expect(['1:30', '1.5', '1,5h', '45m', '45 min'].map(toMinutes)).toEqual([90, 90, 90, 45, 45])
    expect(['', '0', '25', '1:75', 'x'].map(toMinutes)).toEqual([null, null, null, null, null])
  })
})
