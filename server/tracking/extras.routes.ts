import { type Context, Hono } from 'hono'
import { addExtraSchema, answerExtraSchema, askExtraSchema, removeExtraSchema } from '../../shared/schemas/extras'
import type { ChosenAddon, Commission } from '../../shared/types'
import { commissionByCode, getDetail, publicTrack, touch } from '../commissions/commissions'
import { MIN } from '../core/config'
import { db } from '../core/db'
import { fail } from '../core/errors'
import { type AdminEnv, clientIp, idParam, now, siteUrl } from '../core/http'
import { overLimit } from '../core/security'
import { validate } from '../core/validate'
import { tellArtist } from '../mail/notify'
import { getSettings, notifyClient } from '../site/settings'
import {
  addExtra,
  extraRequests,
  fittingExtras,
  MAX_WAITING,
  offeredExtras,
  pendingExtra,
  priceExtra,
  removeExtra,
} from './extras'

const title = (extra: ChosenAddon) => (extra.qty > 1 ? `${extra.qty} × ${extra.name}` : extra.name)
const cost = (amount: number) => `${(amount / 100).toFixed(2)} ${getSettings().currency}`

/** The client asks for an extra on their tracking page. */
export const extraPublicApi = new Hono().post('/public/track/:code/extras', validate('json', askExtraSchema), (c) => {
  if (overLimit(`extra:${clientIp(c)}`, 15, 10 * MIN)) return fail(429, 'Too many attempts. Please wait a few minutes.')
  const cm = commissionByCode(c)
  const { addonId, qty } = c.req.valid('json')
  const addon = offeredExtras(cm).find((offer) => offer.id === addonId)
  if (!addon) return fail(400, 'This extra cannot be added right now.')
  const waiting = extraRequests(cm.id).filter((request) => request.status === 'pending')
  if (waiting.length >= MAX_WAITING) return fail(400, 'Please wait until your other extras have been answered.')

  const extra = priceExtra(cm, addon, qty)
  db.transaction(() => {
    db.prepare('INSERT INTO extra_requests (commission_id, name, qty, amount, created_at) VALUES (?, ?, ?, ?, ?)').run(
      cm.id,
      extra.name,
      extra.qty,
      extra.amount,
      now(),
    )

    db.prepare('UPDATE commissions SET client_unread = client_unread + 1, updated_at = ? WHERE id = ?').run(
      now(),
      cm.id,
    )
  })()

  tellArtist(
    `${cm.clientName} would like an extra on "${cm.title}"`,
    `${title(extra)} for ${cost(extra.amount)}.\n\nAccept or decline it on the commission.`,
    `${siteUrl(c)}/admin/c/${cm.id}`,
  )

  return c.json(publicTrack(commissionByCode(c)), 201)
})

function tellAdded(c: Context, cm: Commission, extra: ChosenAddon) {
  notifyClient(c, cm, 'extra_added', { extra: title(extra), amount: cost(extra.amount) })
}

/** The artist answers what a client asked for, and adds or takes away extras directly. */
export const extraApi = new Hono<AdminEnv>()
  .get('/admin/commissions/:id/extras', (c) => {
    const cm = getDetail(idParam(c))
    return c.json(fittingExtras(cm).map((addon) => ({ id: addon.id, name: addon.name, multiple: addon.multiple })))
  })

  .post('/admin/commissions/:id/extras', validate('json', addExtraSchema), (c) => {
    const cm = getDetail(idParam(c))
    const data = c.req.valid('json')
    let extra: ChosenAddon
    if (data.addonId === null) extra = { name: data.name, qty: 1, amount: data.amount }
    else {
      const addon = fittingExtras(cm).find((offer) => offer.id === data.addonId)
      if (!addon) return fail(400, 'This extra does not fit this commission, or it is already part of it.')
      extra = priceExtra(cm, addon, data.qty)
    }

    if (!extra.name) return fail(400, 'Give the extra a name.')
    addExtra(cm, extra)
    if (data.tell) tellAdded(c, cm, extra)

    return c.json(getDetail(cm.id), 201)
  })

  .delete('/admin/commissions/:id/extras/:index', validate('json', removeExtraSchema), (c) => {
    const cm = getDetail(idParam(c))
    const index = Number(c.req.param('index'))
    // The name is sent along, so a list that has changed meanwhile never loses the wrong one.
    if (cm.addons[index]?.name !== c.req.valid('json').name) return fail(404, 'This extra is not there anymore.')
    removeExtra(cm, index)

    return c.json(getDetail(cm.id))
  })

  .post('/admin/commissions/:id/extra-requests/:requestId', validate('json', answerExtraSchema), (c) => {
    const cm = getDetail(idParam(c))
    const request = pendingExtra(cm.id, idParam(c, 'requestId'))
    if (!request) return fail(400, 'This has already been answered.')
    const { accept } = c.req.valid('json')
    const extra = { name: request.name, qty: request.qty, amount: request.amount }
    db.transaction(() => {
      db.prepare('UPDATE extra_requests SET status = ?, answered_at = ? WHERE id = ?').run(
        accept ? 'accepted' : 'declined',
        now(),
        request.id,
      )

      if (accept) addExtra(cm, extra)
      else touch(cm.id)
    })()

    if (accept) tellAdded(c, cm, extra)
    else notifyClient(c, cm, 'extra_declined', { extra: title(extra), amount: cost(extra.amount) })

    return c.json(getDetail(cm.id))
  })
