import { cleanLook, type SiteSettings } from '../../shared/types'
import { db } from '../db'
import { fail } from '../errors'
import { body, cents, idParam, text, type Api, type Row } from '../http'
import { mapType } from '../model'
import { getSettings } from '../settings'

/** Accepts "name", "@name" or a pasted paypal.me link; anything that is not a plain handle is dropped. */
function paypalHandle(value: unknown): string {
  const handle = text(value, 80)
    .replace(/^https?:\/\//i, '')
    .replace(/^(www\.)?paypal\.me\//i, '')
    .replace(/^@/, '')
    .replace(/\/.*$/, '')
  return /^[A-Za-z0-9]{1,20}$/.test(handle) ? handle : ''
}

/** Site settings and the commission types on offer. */
export function settingsRoutes(api: Api) {
  api.put('/admin/settings', async (c) => {
    const data = await body(c)
    const current = getSettings()
    const currency = text(data.currency, 3).toUpperCase()
    const accent = text(data.accent, 7)
    const next: SiteSettings = {
      artistName: text(data.artistName, 60) || current.artistName,
      tagline: text(data.tagline, 160),
      bio: text(data.bio, 2000, true),
      contact: text(data.contact, 200),
      terms: text(data.terms, 6000, true),
      open: typeof data.open === 'boolean' ? data.open : current.open,
      showQueue: typeof data.showQueue === 'boolean' ? data.showQueue : current.showQueue,
      currency: /^[A-Z]{3}$/.test(currency) ? currency : current.currency,
      accent: /^#[0-9a-fA-F]{6}$/.test(accent) ? accent : current.accent,
      notifyClients: typeof data.notifyClients === 'boolean' ? data.notifyClients : current.notifyClients,
      confirmRequests: typeof data.confirmRequests === 'boolean' ? data.confirmRequests : current.confirmRequests,
      paypalMe: paypalHandle(data.paypalMe),
      watermarkText: text(data.watermarkText, 40),
      heroTitle: text(data.heroTitle, 80),
      showSteps: typeof data.showSteps === 'boolean' ? data.showSteps : current.showSteps,
      showCredit: typeof data.showCredit === 'boolean' ? data.showCredit : current.showCredit,
      look: cleanLook(data.look, current.look),
    }
    db.prepare("INSERT INTO settings (key, value) VALUES ('site', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").run(JSON.stringify(next))
    return c.json(next)
  })

  const allTypes = () => db.prepare('SELECT * FROM commission_types ORDER BY sort, id').all().map((r) => mapType(r as Row))

  api.get('/admin/types', (c) => c.json(allTypes()))

  api.post('/admin/types', async (c) => {
    const data = await body(c)
    const name = text(data.name, 80)
    if (!name) fail(400, 'Give the type a name.')
    const sort = ((db.prepare('SELECT COALESCE(MAX(sort), 0) AS s FROM commission_types').get() as Row).s as number) + 1
    db.prepare('INSERT INTO commission_types (name, description, price, active, sort) VALUES (?, ?, ?, ?, ?)').run(
      name,
      text(data.description, 400, true),
      cents(data.price, 'Price')!,
      data.active === false ? 0 : 1,
      sort,
    )
    return c.json(allTypes(), 201)
  })

  api.patch('/admin/types/:id', async (c) => {
    const id = idParam(c)
    const data = await body(c)
    const name = text(data.name, 80)
    if (!name) fail(400, 'Give the type a name.')
    const result = db
      .prepare('UPDATE commission_types SET name = ?, description = ?, price = ?, active = ? WHERE id = ?')
      .run(name, text(data.description, 400, true), cents(data.price, 'Price')!, data.active === false ? 0 : 1, id)
    if (!result.changes) fail(404, 'Type not found.')
    return c.json(allTypes())
  })

  api.delete('/admin/types/:id', (c) => {
    db.prepare('DELETE FROM commission_types WHERE id = ?').run(idParam(c))
    return c.json(allTypes())
  })
}
