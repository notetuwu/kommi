import { timingSafeEqual } from 'node:crypto'
import { type Context, Hono } from 'hono'
import { MIN } from '../core/config'
import { fail } from '../core/errors'
import { type AdminEnv, clientIp, siteUrl } from '../core/http'
import { overLimit, sha256 } from '../core/security'
import { calendarFile, calendarToken, renewCalendar, stopCalendar } from './calendar'

const same = (a: string, b: string) => timingSafeEqual(Buffer.from(sha256(a)), Buffer.from(sha256(b)))

/** Read by calendar apps, which cannot log in: the secret address is the key. */
export const calendarPublicApi = new Hono().get('/public/calendar/:file', (c) => {
  if (overLimit(`calendar:${clientIp(c)}`, 60, MIN)) return fail(429, 'Too many requests. Please wait a minute.')
  const token = calendarToken()
  const asked = c.req.param('file').replace(/\.ics$/, '')
  if (!token || !same(asked, token)) return fail(404, 'Not found.')

  return c.body(calendarFile(siteUrl(c)), 200, { 'Content-Type': 'text/calendar; charset=utf-8' })
})

const address = (c: Context, token: string | null) => ({
  url: token && `${siteUrl(c)}/api/public/calendar/${token}.ics`,
})

export const calendarApi = new Hono<AdminEnv>()
  .get('/admin/calendar', (c) => c.json(address(c, calendarToken())))
  .post('/admin/calendar', (c) => c.json(address(c, renewCalendar())))
  .delete('/admin/calendar', (c) => {
    stopCalendar()
    return c.json(address(c, null))
  })
