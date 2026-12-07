import { Hono } from 'hono'
import { licenceNamesSchema, licenceSchema, pickLicenceSchema } from '../../shared/schemas/licences'
import { COMMISSION_SELECT, commissionByCode, getDetail, publicTrack, touch } from '../commissions/commissions'
import { mapCommission } from '../commissions/model'
import { MIN } from '../core/config'
import { db } from '../core/db'
import { fail } from '../core/errors'
import { type AdminEnv, clientIp, idParam, type Row } from '../core/http'
import { overLimit } from '../core/security'
import { validate } from '../core/validate'
import { allLicences, licenceOn, rightsPage, setLicence } from './licences'

export const licencePublicApi = new Hono()
  /** The page a client can show to others. */
  .get('/public/rights/:code', (c) => {
    if (overLimit(`rights:${clientIp(c)}`, 60, MIN)) return fail(429, 'Too many lookups. Please wait a minute.')
    const code = c.req.param('code')
    const row = /^[a-z0-9]{12}$/.test(code)
      ? (db.prepare(`${COMMISSION_SELECT} WHERE c.licence_code = ?`).get(code) as Row | undefined)
      : undefined
    const page = row ? rightsPage(mapCommission(row)) : null
    if (!page) return fail(404, 'There is no such page, or these rights are not valid.')

    return c.json(page)
  })

  .post('/public/track/:code/rights', validate('json', licenceNamesSchema), (c) => {
    if (overLimit(`rights-names:${clientIp(c)}`, 20, MIN)) return fail(429, 'Too many attempts. Please wait a minute.')
    const cm = commissionByCode(c)
    if (!licenceOn(cm.id)) return fail(400, 'This commission has no usage rights page.')
    db.prepare('UPDATE commissions SET licence_names = ? WHERE id = ?').run(Number(c.req.valid('json').show), cm.id)
    touch(cm.id)

    return c.json(publicTrack(commissionByCode(c)))
  })

export const licenceApi = new Hono<AdminEnv>()
  .get('/admin/licences', (c) => c.json(allLicences()))

  .post('/admin/licences', validate('json', licenceSchema), (c) => {
    if (allLicences().length >= 20) return fail(400, 'There can be up to 20 licences.')
    const { name, body } = c.req.valid('json')
    db.prepare('INSERT INTO licences (name, body) VALUES (?, ?)').run(name, body)

    return c.json(allLicences(), 201)
  })

  .patch('/admin/licences/:id', validate('json', licenceSchema), (c) => {
    const { name, body } = c.req.valid('json')
    const result = db.prepare('UPDATE licences SET name = ?, body = ? WHERE id = ?').run(name, body, idParam(c))
    if (!result.changes) return fail(404, 'Licence not found.')

    return c.json(allLicences())
  })

  .delete('/admin/licences/:id', (c) => {
    db.prepare('DELETE FROM licences WHERE id = ?').run(idParam(c))
    return c.json(allLicences())
  })

  .put('/admin/commissions/:id/licence', validate('json', pickLicenceSchema), (c) => {
    const { id } = getDetail(idParam(c))
    const { licenceId } = c.req.valid('json')
    const licence = licenceId === null ? null : allLicences().find((one) => one.id === licenceId)
    if (licence === undefined) return fail(404, 'Licence not found.')
    setLicence(id, licence)
    touch(id)

    return c.json(getDetail(id))
  })
