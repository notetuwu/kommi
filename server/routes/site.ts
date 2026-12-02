import { readFile } from 'node:fs/promises'
import { ACTIVE, type ClientPage, type PublicReview, type QueueItem, type SiteData } from '../../shared/types'
import { captchaSiteKey } from '../captcha'
import { clientByContact, clientLink, createClient, normContact } from '../clients'
import { COMMISSION_SELECT } from '../commissions'
import { MIN } from '../config'
import { db } from '../db'
import { fail } from '../errors'
import { body, clientIp, idParam, now, siteUrl, text, type Api, type Row } from '../http'
import { imagePath } from '../images'
import { looksLikeEmail, mailEnabled } from '../mail'
import { allWorks, mapCommission } from '../model'
import { tellArtist } from '../notify'
import { activeAddons, availability } from '../slots'
import { paypalClientId } from '../paypal'
import { overLimit } from '../security'
import { firstName, getSettings, sendTemplate } from '../settings'
import { needsSetup } from '../users'

/** The public pages: home, gallery images, client pages, "find my commissions" and reviews. */
export function siteRoutes(api: Api) {
  api.get('/public/site', (c) => {
    const settings = getSettings()
    const { types, slotsLeft, full } = availability(settings)
    let queue: QueueItem[] = []
    if (settings.showQueue) {
      const placeholders = ACTIVE.map(() => '?').join(',')
      queue = db
        .prepare(`SELECT client_name, type_name, status FROM commissions WHERE status IN (${placeholders}) ORDER BY id`)
        .all(...ACTIVE)
        .map((r) => {
          const row = r as Row
          // Only an initial is public, never the client's full name.
          const initial = [...String(row.client_name).trim()][0]?.toUpperCase() ?? '?'
          return { label: `${initial}.`, typeName: row.type_name, status: row.status }
        })
    }
    const reviews: PublicReview[] = db
      .prepare('SELECT id, author, body, rating FROM reviews WHERE approved = 1 ORDER BY id DESC LIMIT 12')
      .all()
      .map((r) => r as PublicReview)
    return c.json({
      needsSetup: needsSetup(),
      settings,
      types,
      queue,
      works: allWorks(),
      reviews,
      addons: activeAddons(),
      full,
      slotsLeft,
      waitlist: mailEnabled(),
      paypalClientId: paypalClientId(),
      confirmEmail: mailEnabled() && settings.confirmRequests,
      turnstileSiteKey: captchaSiteKey(),
    } satisfies SiteData)
  })

  /** Gallery images are public and never change once stored, so browsers may cache them for good. */
  api.get('/public/works/:id/image', async (c) => {
    const row = db.prepare('SELECT file_key FROM works WHERE id = ?').get(idParam(c)) as Row | undefined
    if (!row) fail(404, 'Not found.')
    const data = await readFile(imagePath('works', row!.file_key, c.req.query('size') === 'thumb' ? 'thumb' : 'full'))
    return c.body(data, 200, { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable' })
  })

  /** A client's own page: every commission grouped under their private link. */
  api.get('/public/client/:token', (c) => {
    if (overLimit(`track:${clientIp(c)}`, 60, MIN)) fail(429, 'Too many lookups. Please wait a minute.')
    const token = c.req.param('token')
    const client = /^[A-Za-z0-9_-]{20,80}$/.test(token)
      ? (db.prepare('SELECT * FROM clients WHERE token = ?').get(token) as Row | undefined)
      : undefined
    if (!client) fail(404, 'This link does not match any client.')
    const commissions = (db.prepare(`${COMMISSION_SELECT} WHERE c.client_id = ? ORDER BY c.id DESC`).all(client!.id) as Row[]).map((r) => {
      const cm = mapCommission(r)
      return {
        code: cm.code,
        title: cm.title,
        typeName: cm.typeName,
        status: cm.status,
        price: cm.status === 'requested' ? null : cm.price,
        paid: cm.paid,
        createdAt: cm.createdAt,
      }
    })
    return c.json({ name: String(client!.name).split(/\s+/)[0], commissions } satisfies ClientPage)
  })

  /**
   * "Find my commissions". Only an email address can be looked up, because receiving the email is what
   * proves the person owns it. The answer is the same whether or not anything was found.
   */
  api.post('/public/lookup', async (c) => {
    if (overLimit(`lookup:${clientIp(c)}`, 5, 60 * MIN)) fail(429, 'Too many attempts. Please try again later.')
    const contact = text((await body(c)).contact, 160)
    if (!looksLikeEmail(contact)) {
      return c.json({ sent: false, message: 'Lookup works with the email address you gave when commissioning. If you used a different contact, ask for your personal link.' })
    }
    if (!mailEnabled()) {
      return c.json({ sent: false, message: 'Email lookup is not available right now. Please ask for your personal link.' })
    }
    const key = normContact(contact)
    // At most a few emails per address per hour, so the form cannot be used to flood someone's inbox.
    if (!overLimit(`lookup-to:${key}`, 3, 60 * MIN)) {
      const owned = db.prepare('SELECT id, client_id, client_name FROM commissions WHERE LOWER(TRIM(client_contact)) = ? ORDER BY id').all(key) as Row[]
      if (owned.length) {
        const clientId = clientByContact(contact)?.id ?? owned.find((r) => r.client_id)?.client_id ?? createClient(owned[0].client_name, contact)
        db.prepare('UPDATE commissions SET client_id = ? WHERE client_id IS NULL AND LOWER(TRIM(client_contact)) = ?').run(clientId, key)
        const link = clientLink(clientId)!
        sendTemplate(contact, 'lookup', {
          name: firstName(String(owned[0].client_name)),
          title: '',
          link: `${siteUrl(c)}/client/${link.token}`,
          artist: getSettings().artistName,
        })
      }
    }
    return c.json({ sent: true, message: 'If there are commissions under that address, a link is on its way. Check your inbox.' })
  })

  /** A client with a finished commission may leave one review. It stays hidden until approved. */
  api.post('/public/track/:code/review', async (c) => {
    if (overLimit(`review:${clientIp(c)}`, 5, 60 * MIN)) fail(429, 'Too many attempts. Please try again later.')
    const code = c.req.param('code').toLowerCase()
    const cm = /^[a-z0-9]{12}$/.test(code)
      ? (db.prepare('SELECT id, status, client_name, title FROM commissions WHERE code = ?').get(code) as Row | undefined)
      : undefined
    if (!cm) fail(404, 'No commission found for that code.')
    if (cm!.status !== 'completed') fail(400, 'Reviews open once the commission is finished.')
    if (db.prepare('SELECT 1 FROM reviews WHERE commission_id = ?').get(cm!.id)) fail(400, 'You have already left a review. Thank you!')

    const data = await body(c)
    const message = text(data.body, 800, true)
    const author = text(data.author, 60) || String(cm!.client_name).split(/\s+/)[0]
    const rating = Number(data.rating)
    if (message.length < 5) fail(400, 'Please write a few words.')
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) fail(400, 'Please pick a rating from 1 to 5.')

    db.prepare('INSERT INTO reviews (commission_id, author, body, rating, approved, created_at) VALUES (?, ?, ?, ?, 0, ?)').run(cm!.id, author, message, rating, now())
    tellArtist(`New review from ${author}`, `${author} left a ${rating}/5 review for "${cm!.title}":\n\n${message}\n\nApprove it to show it on your page.`, `${siteUrl(c)}/admin/showcase`)
    return c.json({ ok: true }, 201)
  })
}
