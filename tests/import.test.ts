import { describe, expect, it } from 'vitest'
import { FIELDS, guess, readRow } from '../src/import/columns'
import { decode, readCsv } from '../src/import/csv'
import { readDate, readMoney, readStatus } from '../src/import/values'
import { ok, refused, startSite } from './helpers'

describe('reading a spreadsheet', () => {
  it('splits columns, quotes and line breaks', () => {
    const text = '\uFEFFName;Note\r\n"Sam; B";"said ""hi""\nand left"\r\n;\r\nKim;x'
    expect(readCsv(text)).toEqual([
      ['Name', 'Note'],
      ['Sam; B', 'said "hi"\nand left'],
      ['Kim', 'x'],
    ])

    expect(decode(new Uint8Array([0x4a, 0xfc]).buffer)).toBe('Jü')
  })

  it('reads amounts', () => {
    expect(['€1,234.50', '1.234,50 €', '45', '45.5', '$1,200', '1200'].map(readMoney)).toEqual([
      123450, 123450, 4500, 4550, 120000, 120000,
    ])
    expect(['free', '', '-5'].map(readMoney)).toEqual([null, null, null])
  })

  it('reads dates', () => {
    expect(['2026-3-4', '4.3.2026', '04/03/26'].map((text) => readDate(text, false))).toEqual(
      Array(3).fill('2026-03-04'),
    )
    expect(readDate('03/04/2026', true)).toBe('2026-03-04')
    expect(['31.02.2026', 'soon', '13/13/2026'].map((text) => readDate(text, false))).toEqual([null, null, null])
  })

  it('reads statuses', () => {
    expect(['Done', 'WIP', 'Not started', 'In queue', 'Refunded', '???'].map(readStatus)).toEqual([
      'completed',
      'in_progress',
      'queued',
      'queued',
      'cancelled',
      null,
    ])
  })

  it('matches columns and names what it could not read', () => {
    const mapping = guess(['Client', 'E-mail', 'Price', 'Paid?', 'Deadline', 'Status'])

    expect(FIELDS.filter(({ key }) => mapping[key] >= 0)).toHaveLength(6)
    const options = { monthFirst: false, status: 'completed' } as const
    const good = readRow(['Sam', 'sam@example.com', '50', 'yes', '2026-03-04', 'weird'], mapping, options)

    expect([good.row.paid, good.row.status, good.problems]).toEqual([5000, 'completed', ['Status: "weird"']])
    expect(readRow(['', '', '', '', '', ''], mapping, options).broken).toBe(true)
  })
})

describe('importing', async () => {
  const site = await startSite()
  const artist = site.browser()

  await artist.login()
  const { admin } = artist.api
  const row = {
    clientName: 'Sam',
    clientContact: 'sam@example.com',
    title: '',
    typeName: 'Sketch',
    description: '',
    privateNotes: 'old list',
    status: 'completed',
    price: 5000,
    paid: 5000,
    dueDate: null,
    date: '2025-05-06',
  } as const

  it('adds commissions with their date and payment', async () => {
    expect(await ok(admin.import.$post({ json: { rows: [row] } }))).toEqual({ added: 1 })
    const [cm] = (await ok(admin.commissions.$get())).commissions
    expect([cm.title, cm.paid, cm.createdAt.slice(0, 10), cm.privateNotes]).toEqual([
      'Sketch for Sam',
      5000,
      '2025-05-06',
      'old list',
    ])

    expect((await ok(admin.income.$get({ query: { year: '2025' } }))).total).toBe(5000)
  })

  it('adds all rows or none', async () => {
    await refused(admin.import.$post({ json: { rows: [row, { ...row, clientName: '' }] } }), 400)
    expect((await ok(admin.commissions.$get())).commissions).toHaveLength(1)
    await refused(site.browser().api.admin.import.$post({ json: { rows: [row] } }), 401)
  })

  it('takes a long list', async () => {
    const rows = Array.from({ length: 400 }, (_, i) => ({ ...row, clientName: `C${i}`, description: 'x'.repeat(500) }))
    expect(await ok(admin.import.$post({ json: { rows } }))).toEqual({ added: 400 })
  })
})
