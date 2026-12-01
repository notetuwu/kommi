import { captchaSiteKey, checkCaptcha } from '../captcha'
import { normContact } from '../clients'
import { insertAttachments, insertCommission, type StoredReference } from '../commissions'
import { MIN } from '../config'
import { db } from '../db'
import { fail } from '../errors'
import { clientIp, fileName, now, readUpload, siteUrl, text, type Api, type Row } from '../http'
import { removeImage, storeReference, withUploadSlot } from '../images'
import { looksLikeEmail, mailEnabled } from '../mail'
import { hit, isLimited, newToken, newTrackingCode, overLimit, sha256 } from '../security'
import { firstName, getSettings, sendTemplate } from '../settings'
import { announceRequest, isBlocked, type PendingPayload } from '../spam'

/** The request form, and the confirmation link from its email. */
export function requestRoutes(api: Api) {
  api.post('/public/requests', async (c) => {
    const ip = clientIp(c)
    const settings = getSettings()
    if (!settings.open) fail(403, 'Commissions are closed right now.')
    // Checked before the (possibly large) body is read.
    if (isLimited(`request:${ip}`, 5) || isLimited('request:all', 60)) {
      fail(429, 'Too many requests right now. Please try again later.')
    }
    // With email set up, a request only reaches the artist once its sender has opened a link in their inbox.
    const confirm = mailEnabled() && settings.confirmRequests

    return withUploadSlot(async () => {
      const { field, files } = await readUpload(c)

      // Spam gets an answer that looks like success, and nothing is stored.
      const dropped = () => c.json(confirm ? { confirm: true } : { code: newTrackingCode() }, 201)

      // Honeypot: real visitors never see or fill this field.
      if (text(field('website'), 200)) return dropped()

      const clientName = text(field('name'), 80)
      const clientContact = text(field('contact'), 160)
      const description = text(field('description'), 4000, true)
      const refs = text(field('refs'), 2000, true)
      if (!clientName) fail(400, 'Please tell me your name.')
      if (!clientContact) fail(400, 'Please add a way to contact you.')
      if (confirm && !looksLikeEmail(clientContact)) fail(400, 'Please enter your email address - you will get a link there to confirm your request.')
      if (description.length < 10) fail(400, 'Please describe what you would like in a little more detail.')

      let typeName = ''
      let price: number | null = null
      if (field('typeId')) {
        const type = db.prepare('SELECT * FROM commission_types WHERE id = ? AND active = 1').get(Number(field('typeId'))) as Row | undefined
        if (!type) fail(400, 'That commission type is not available.')
        typeName = type!.name
        price = type!.price
      }

      if (captchaSiteKey()) {
        const result = await checkCaptcha(text(field('captcha'), 2048), ip)
        if (result === 'unreachable') fail(503, 'The spam check could not be reached. Please try again in a moment.')
        if (result === 'failed') fail(400, 'The spam check did not pass. Please try it again.')
      }

      if (isBlocked(clientContact, ip)) return dropped()

      const contactKey = normContact(clientContact)
      if (confirm) {
        // A few confirmation emails per address per day, so the form cannot be used to flood someone's inbox.
        if (isLimited(`confirm-to:${contactKey}`, 3)) {
          fail(429, 'A confirmation email was already sent to this address. Check your inbox and spam folder, or try again tomorrow.')
        }
        const waiting = (db.prepare("SELECT COUNT(*) AS n FROM pending_requests WHERE payload != ''").get() as Row).n as number
        if (waiting >= 300) fail(429, 'Too many requests right now. Please try again later.')
      }

      hit(`request:${ip}`, 60 * MIN)
      hit('request:all', 60 * MIN)

      const stored: StoredReference[] = []
      try {
        for (const file of files) stored.push({ ...(await storeReference(file)), name: fileName(file.name) })
      } catch (err) {
        for (const image of stored) removeImage('refs', image.key, image.ext)
        throw err
      }

      const title = text(field('title'), 120) || `${typeName || 'Commission'} for ${clientName}`

      if (confirm) {
        hit(`confirm-to:${contactKey}`, 24 * 60 * MIN)
        const token = newToken()
        const payload: PendingPayload = { clientName, clientContact, typeName, price, title, description, refs, images: stored }
        try {
          db.prepare('INSERT INTO pending_requests (token_hash, contact, ip, payload, size, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
            sha256(token),
            contactKey,
            ip,
            JSON.stringify(payload),
            stored.reduce((sum, image) => sum + image.size, 0),
            now(),
          )
        } catch (err) {
          for (const image of stored) removeImage('refs', image.key, image.ext)
          throw err
        }
        sendTemplate(clientContact, 'confirm', {
          name: firstName(clientName),
          title,
          link: `${siteUrl(c)}/confirm/${token}`,
          artist: settings.artistName,
        })
        return c.json({ confirm: true }, 201)
      }

      const { id, code } = insertCommission({ clientName, clientContact, typeName, title, description, refs, status: 'requested', price, dueDate: null, requestIp: ip })
      insertAttachments(id, stored)
      announceRequest(c, id, { clientName, clientContact, title, description, images: stored })
      return c.json({ code }, 201)
    })
  })

  /** The link from the confirmation email: turns the waiting request into a real one. */
  api.post('/public/requests/confirm/:token', (c) => {
    if (overLimit(`confirm:${clientIp(c)}`, 30, 10 * MIN)) fail(429, 'Too many attempts. Please wait a few minutes.')
    const row = db.prepare('SELECT * FROM pending_requests WHERE token_hash = ?').get(sha256(c.req.param('token'))) as Row | undefined
    if (!row) fail(404, 'This confirmation link has expired or is not valid. Please send your request again.')
    // Opening the link a second time just leads to the same commission.
    if (row!.confirmed_code) return c.json({ code: row!.confirmed_code as string })

    const p = JSON.parse(row!.payload) as PendingPayload
    const created = db.transaction(() => {
      const commission = insertCommission({
        clientName: p.clientName,
        clientContact: p.clientContact,
        typeName: p.typeName,
        title: p.title,
        description: p.description,
        refs: p.refs,
        status: 'requested',
        price: p.price,
        dueDate: null,
        requestIp: row!.ip,
      })
      insertAttachments(commission.id, p.images)
      db.prepare("UPDATE pending_requests SET confirmed_code = ?, payload = '', size = 0 WHERE id = ?").run(commission.code, row!.id)
      return commission
    })()

    announceRequest(c, created.id, p)
    // Their address is now proven to be theirs, so the tracking link can safely go there.
    sendTemplate(p.clientContact, 'received', {
      name: firstName(p.clientName),
      title: p.title,
      link: `${siteUrl(c)}/track/${created.code}`,
      artist: getSettings().artistName,
    })
    return c.json({ code: created.code }, 201)
  })
}
