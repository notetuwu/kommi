import { Hono } from 'hono'
import { approvalSchema, tickPinSchema } from '../../shared/schemas/track'
import { commissionByCode, getDetail, publicTrack, touch } from '../commissions/commissions'
import { MIN } from '../core/config'
import { db } from '../core/db'
import { fail } from '../core/errors'
import { type AdminEnv, clientIp, idParam, now, siteUrl } from '../core/http'
import { overLimit } from '../core/security'
import { validate } from '../core/validate'
import { tellArtist } from '../mail/notify'
import { addPins, pinsFit, tickPin } from './pins'

export const approvalPublicApi = new Hono()
  /**
   * The client answers an update that asked for their approval: go ahead, or change something.
   * Asking for changes needs a few words on what to change, and uses up one of the included rounds.
   */
  .post('/public/track/:code/updates/:updateId/approval', validate('json', approvalSchema), (c) => {
    if (overLimit(`approval:${clientIp(c)}`, 20, 10 * MIN))
      return fail(429, 'Too many attempts. Please wait a few minutes.')

    const cm = commissionByCode(c)
    if (cm.status === 'declined' || cm.status === 'cancelled') return fail(400, 'This commission is closed.')
    const updateId = idParam(c, 'updateId')
    const { decision, message, pins: marked } = c.req.valid('json')
    const pins = decision === 'changes' ? marked : []
    if (!pinsFit(updateId, pins)) return fail(400, 'Invalid request.')

    const answered = db.transaction(() => {
      // Answered once: a second click, or a second tab, finds nothing left to answer.
      const claimed = db
        .prepare(
          "UPDATE updates SET approval = ?, answered_at = ? WHERE id = ? AND commission_id = ? AND author = 'artist' AND approval = 'pending'",
        )
        .run(decision, now(), updateId, cm.id)

      if (!claimed.changes) return false
      addPins(pins)

      if (message)
        db.prepare("INSERT INTO updates (commission_id, message, author, created_at) VALUES (?, ?, 'client', ?)").run(
          cm.id,
          message,
          now(),
        )

      db.prepare('UPDATE commissions SET client_unread = client_unread + 1, updated_at = ? WHERE id = ?').run(
        now(),
        cm.id,
      )

      return true
    })()

    if (!answered) return fail(400, 'This has already been answered.')

    const list = pins.map((pin, index) => `${index + 1}. ${pin.note}`).join('\n')
    const wishes = [message, list].filter(Boolean).join('\n\n')
    tellArtist(
      decision === 'approved'
        ? `${cm.clientName} approved "${cm.title}"`
        : `${cm.clientName} asked for changes on "${cm.title}"`,
      decision === 'approved'
        ? `${cm.clientName} is happy for you to continue.${message ? `\n\n${message}` : ''}`
        : `${cm.clientName} wrote:\n\n${wishes}`,
      `${siteUrl(c)}/admin/c/${cm.id}`,
    )

    return c.json(publicTrack(commissionByCode(c)))
  })

/** The artist ticks off what the client marked. */
export const pinApi = new Hono<AdminEnv>().patch(
  '/admin/commissions/:id/pins/:pinId',
  validate('json', tickPinSchema),
  (c) => {
    const id = idParam(c)
    if (!tickPin(id, idParam(c, 'pinId'), c.req.valid('json').done)) return fail(404, 'This pin is not there anymore.')
    touch(id)

    return c.json(getDetail(id))
  },
)
