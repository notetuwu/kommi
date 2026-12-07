import { Hono } from 'hono'
import { awaySchema } from '../../shared/schemas/away'
import { fail } from '../core/errors'
import type { AdminEnv } from '../core/http'
import { validate } from '../core/validate'
import { notifyClient } from '../site/settings'
import { awayNow, endAway, runningCommissions, startAway } from './away'

const readable = (date: string) =>
  new Date(`${date}T00:00Z`).toLocaleDateString('en', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })

/** Time off. */
export const awayApi = new Hono<AdminEnv>()
  .post('/admin/away', validate('json', awaySchema), (c) => {
    const { shift, tell, ...away } = c.req.valid('json')
    if (away.to < new Date().toISOString().slice(0, 10)) return fail(400, 'The last day has already passed.')
    // Saving twice would move the due dates twice.
    if (awayNow()) return fail(400, 'Time off is already set. End it first to change it.')
    startAway(away, shift)

    if (tell)
      for (const cm of runningCommissions())
        notifyClient(c, cm, 'away', {
          from: readable(away.from),
          to: readable(away.to),
          message: away.message,
          due: cm.dueDate ? `Your commission is now expected on ${readable(cm.dueDate)}.` : '',
        })

    return c.json({ away: awayNow() }, 201)
  })

  .delete('/admin/away', (c) => {
    endAway()
    return c.json({ away: null })
  })
