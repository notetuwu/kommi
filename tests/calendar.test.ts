import { describe, expect, it } from 'vitest'
import { ok, refused, startSite } from './helpers'

const site = await startSite()
const { artist, client, id } = await site.withRequest()
const { admin } = artist.api
const read = async (url: string | null) => {
  const res = await client.fetch(new URL(url ?? '').pathname.replace(/^\/api/, ''))
  return { status: res.status, text: (await res.text()).replace(/\r\n /g, '') }
}

describe('the calendar link', () => {
  it('is off until the artist makes it', async () => {
    expect((await ok(admin.calendar.$get())).url).toBeNull()
    await refused(client.fetch('/public/calendar/null.ics'), 404)
    await refused(client.fetch('/admin/calendar'), 401)
  })

  it('lists open commissions with a due date, safely written', async () => {
    const { url } = await ok(admin.calendar.$post())

    expect((await read(url)).text).not.toContain('VEVENT')

    const json = {
      status: 'queued',
      dueDate: '2027-02-28',
      title: 'Cat; dog,\\ and a very long title '.repeat(3),
    } as const

    await ok(admin.commissions[':id'].$patch({ param: { id }, json }))
    const { text } = await read(url)

    expect(text).toContain('DTSTART;VALUE=DATE:20270228\r\nDTEND;VALUE=DATE:20270301')
    expect(text).toContain('SUMMARY:Due: Cat\\; dog\\,\\\\ and')
    await ok(admin.commissions[':id'].$patch({ param: { id }, json: { status: 'completed' } }))
    expect((await read(url)).text).not.toContain('VEVENT')
  })

  it('stops an old link when a new one is made, and all when switched off', async () => {
    const old = (await ok(admin.calendar.$get())).url
    const { url } = await ok(admin.calendar.$post())

    expect((await read(old)).status).toBe(404)
    expect((await read(url)).status).toBe(200)
    await ok(admin.calendar.$delete())
    expect((await read(url)).status).toBe(404)
  })
})
