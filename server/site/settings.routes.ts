import { Hono } from 'hono'
import type { z } from 'zod'
import { addonSchema, settingsSchema, typeSchema, workKindSchema } from '../../shared/schemas/settings'
import {
  cleanDemo,
  cleanLinks,
  cleanLook,
  cleanProcesses,
  cleanQuestions,
  type SiteSettings,
  workKind,
} from '../../shared/types'
import { mapAddon } from '../commissions/model'
import { db } from '../core/db'
import { fail } from '../core/errors'
import { type AdminEnv, idParam, type Row } from '../core/http'
import { validate } from '../core/validate'
import { removeImage } from '../files/images'
import { availability } from '../requests/slots'
import { advanceWaitlist, notifyWaitlist } from '../requests/waitlist'
import { getSettings } from './settings'
import { applyWorkKind } from './work-kinds'

/** Accepts "name", "@name" or a pasted paypal.me link; anything that is not a plain handle is dropped. */
function paypalHandle(value: string): string {
  const handle = value
    .replace(/^https?:\/\//i, '')
    .replace(/^(www\.)?paypal\.me\//i, '')
    .replace(/^@/, '')
    .replace(/\/.*$/, '')
  return /^[A-Za-z0-9]{1,20}$/.test(handle) ? handle : ''
}

const allTypes = () => availability(getSettings(), false).types

// ---- Extras: priced add-ons for the request form -------------------------------------

const allAddons = () => (db.prepare('SELECT * FROM addons ORDER BY sort, id').all() as Row[]).map(mapAddon)

const addonRow = (data: z.infer<typeof addonSchema>) =>
  [
    data.name,
    data.description,
    data.price ?? 0,
    data.percent ?? 0,
    Number(data.multiple === true),
    Number(data.active !== false),
    JSON.stringify(data.types ?? []),
    data.prompt,
  ] as const

const typeRow = (data: z.infer<typeof typeSchema>) =>
  [
    data.name,
    data.description,
    data.price,
    Number(data.onRequest === true),
    Number(data.active !== false),
    data.shipping,
  ] as const

/** Site settings and the commission types on offer. */
export const settingsApi = new Hono<AdminEnv>()
  .put('/admin/settings', validate('json', settingsSchema), (c) => {
    const { look, questions, processes, demo, links, ...data } = c.req.valid('json')
    const current = getSettings()
    const currency = data.currency.toUpperCase()
    // Anything that was not sent, or makes no sense, keeps its saved value.
    const sent = Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined))
    const next: SiteSettings = {
      ...current,
      ...sent,
      artistName: data.artistName || current.artistName,
      currency: /^[A-Z]{3}$/.test(currency) ? currency : current.currency,
      accent: /^#[0-9a-fA-F]{6}$/.test(data.accent) ? data.accent : current.accent,
      paypalMe: paypalHandle(data.paypalMe),
      look: cleanLook(look, current.look),
      questions: questions === undefined ? current.questions : cleanQuestions(questions),
      processes: processes === undefined ? current.processes : cleanProcesses(processes),
      links: links === undefined ? current.links : cleanLinks(links),
      demo: cleanDemo(demo, current.demo),
    }

    db.prepare(
      "INSERT INTO settings (key, value) VALUES ('site', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
    ).run(JSON.stringify(next))

    // Opening commissions again is what the waitlist has been waiting for.
    if (next.open && !current.open && next.waitlistAuto && !availability(next).full) notifyWaitlist(c)
    // More slots, or the queue switched on, can let someone in.
    else advanceWaitlist(c)

    return c.json(next)
  })

  /** Questions, stages, heading and example types for a kind of work, instead of or next to the site's own. */
  .post('/admin/work-kind', validate('json', workKindSchema), (c) => {
    const { kind: key, mode } = c.req.valid('json')
    const kind = workKind(key)
    if (!kind) return fail(404, 'That kind of work is not known.')
    const current = getSettings()
    const next = applyWorkKind(current, kind, mode)

    db.prepare(
      "INSERT INTO settings (key, value) VALUES ('site', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
    ).run(JSON.stringify(next))

    return c.json(next)
  })

  .get('/admin/types', (c) => c.json(allTypes()))

  .post('/admin/types', validate('json', typeSchema), (c) => {
    const data = c.req.valid('json')
    const sort = ((db.prepare('SELECT COALESCE(MAX(sort), 0) AS s FROM commission_types').get() as Row).s as number) + 1
    db.prepare(
      'INSERT INTO commission_types (name, description, price, on_request, active, shipping, sort, slots) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    ).run(...typeRow(data), sort, data.slots)

    return c.json(allTypes(), 201)
  })

  .patch('/admin/types/:id', validate('json', typeSchema), (c) => {
    const data = c.req.valid('json')
    const result = db
      .prepare(
        'UPDATE commission_types SET name = ?, description = ?, price = ?, on_request = ?, active = ?, shipping = ?, slots = ? WHERE id = ?',
      )
      .run(...typeRow(data), data.slots, idParam(c))

    if (!result.changes) return fail(404, 'Type not found.')
    advanceWaitlist(c)

    return c.json(allTypes())
  })

  .delete('/admin/types/:id', (c) => {
    db.prepare('DELETE FROM commission_types WHERE id = ?').run(idParam(c))
    // Its example pictures go with it.
    const examples = db.prepare('SELECT id, file_key FROM works WHERE example_of = ?').all(idParam(c)) as Row[]
    for (const example of examples) removeImage('works', example.file_key)
    db.prepare('DELETE FROM works WHERE example_of = ?').run(idParam(c))
    // Nobody can get a slot for a type that is gone.
    db.prepare('DELETE FROM waitlist WHERE type_id = ?').run(idParam(c))

    return c.json(allTypes())
  })

  .get('/admin/addons', (c) => c.json(allAddons()))

  .post('/admin/addons', validate('json', addonSchema), (c) => {
    const input = addonRow(c.req.valid('json'))
    const sort = ((db.prepare('SELECT COALESCE(MAX(sort), 0) AS s FROM addons').get() as Row).s as number) + 1

    db.prepare(
      'INSERT INTO addons (name, description, price, percent, multiple, active, types, prompt, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    ).run(...input, sort)

    return c.json(allAddons(), 201)
  })

  .patch('/admin/addons/:id', validate('json', addonSchema), (c) => {
    const result = db
      .prepare(
        'UPDATE addons SET name = ?, description = ?, price = ?, percent = ?, multiple = ?, active = ?, types = ?, prompt = ? WHERE id = ?',
      )
      .run(...addonRow(c.req.valid('json')), idParam(c))

    if (!result.changes) return fail(404, 'Extra not found.')

    return c.json(allAddons())
  })

  .delete('/admin/addons/:id', (c) => {
    db.prepare('DELETE FROM addons WHERE id = ?').run(idParam(c))
    return c.json(allAddons())
  })
