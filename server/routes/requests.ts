import { Hono } from 'hono'
import { requestSchema } from '../../shared/schemas/request'
import { questionsFor, readAnswers } from '../../shared/types'
import { takesRequests } from '../away'
import { captchaSiteKey, checkCaptcha } from '../captcha'
import { normContact } from '../clients'
import { insertAttachments, insertCommission, type StoredReference } from '../commissions'
import { MIN } from '../config'
import { db } from '../db'
import { fail } from '../errors'
import { clientIp, fileName, now, type Row, readUpload, siteUrl } from '../http'
import { removeImage, storeReference, withUploadSlot } from '../images'
import { looksLikeEmail, mailEnabled } from '../mail'
import { hit, isLimited, newToken, newTrackingCode, sha256 } from '../security'
import { firstName, getSettings, sendTemplate } from '../settings'
import { availability, priceAddons } from '../slots'
import { announceRequest, isBlocked, type PendingPayload } from '../spam'
import { check, takesUpload } from '../validate'

/** The request form, and the confirmation link from its email. */
export const requestApi = new Hono().post('/public/requests', takesUpload(requestSchema), async (c) => {
  const ip = clientIp(c)
  const settings = getSettings()
  if (!takesRequests(settings)) return fail(403, 'Commissions are closed right now.')
  // Checked before the (possibly large) body is read.
  if (isLimited(`request:${ip}`, 5) || isLimited('request:all', 60)) {
    fail(429, 'Too many requests right now. Please try again later.')
  }
  // With email set up, a request only reaches the artist once its sender has opened a link in their inbox.
  const confirm = mailEnabled() && settings.confirmRequests

  return withUploadSlot(async () => {
    const { texts, files } = await readUpload(c)

    // Spam gets an answer that looks like success, and nothing is stored.
    const dropped = () => c.json(confirm ? { confirm: true } : { code: newTrackingCode() }, 201)

    // Honeypot: real visitors never see or fill this field.
    if (texts.website?.trim()) return dropped()

    const data = check(requestSchema, texts)
    const { name: clientName, contact: clientContact, description, refs } = data
    if (confirm && !looksLikeEmail(clientContact))
      return fail(400, 'Please enter your email address - you will get a link there to confirm your request.')

    const open = availability(settings)
    if (open.full) return fail(403, 'All slots are taken right now. Please check back soon.')
    let typeName = ''
    let typeId: number | null = null
    let price: number | null = null
    let shippingFee: number | null = null
    let onRequest = false
    if (data.typeId) {
      const type = open.types.find((t) => t.id === Number(data.typeId))
      if (!type) return fail(400, 'That commission type is not available.')
      if (type.slotsLeft === 0)
        return fail(
          403,
          `All slots for "${type.name}" are taken right now. Please pick something else or check back soon.`,
        )
      typeName = type.name
      typeId = type.id
      // A price agreed after the request: no starting price, so shares of it come to nothing yet.
      onRequest = type.onRequest
      price = onRequest ? null : type.price
      shippingFee = type.shipping
    }

    // Extras are priced here, from what is on offer right now: an amount sent by the form is never trusted.
    const addons = priceAddons(data.addons, price ?? 0, typeId)
    const extras = addons.reduce((sum, addon) => sum + addon.amount, 0)
    if (extras > 0 || price !== null) price = (price ?? 0) + extras
    // A type that ships a physical item needs an address, and its shipping is part of the price.
    if (shippingFee !== null) {
      if (!data.address) return fail(400, 'Please add the address to send it to.')
      price = (price ?? 0) + shippingFee
    }
    const shipping = shippingFee === null ? undefined : { address: data.address, fee: shippingFee }
    // The extras and shipping chosen are kept, and the artist sets the whole price once it is agreed.
    if (onRequest) price = null

    // Answers are checked against the questions as they are now, and kept with their wording.
    let sentAnswers: unknown = {}
    try {
      sentAnswers = data.answers ? JSON.parse(data.answers) : {}
    } catch {
      return fail(400, 'Please answer the questions again.')
    }
    // Only the questions for the chosen type count; answers to others, from switching types, are left out.
    const read = readAnswers(questionsFor(settings.questions, typeId), sentAnswers)
    if ('error' in read) return fail(400, read.error)
    const { answers } = read

    // The terms are kept exactly as they read at this moment, so later edits never change what was agreed.
    let terms: { text: string; acceptedAt: string } | null = null
    if (settings.terms.trim()) {
      if (data.terms !== '1') return fail(400, 'Please read and accept the terms.')
      terms = { text: settings.terms, acceptedAt: now() }
    }

    if (captchaSiteKey()) {
      const result = await checkCaptcha(data.captcha, ip)
      if (result === 'unreachable')
        return fail(503, 'The spam check could not be reached. Please try again in a moment.')
      if (result === 'failed') return fail(400, 'The spam check did not pass. Please try it again.')
    }

    if (isBlocked(clientContact, ip)) return dropped()

    const contactKey = normContact(clientContact)
    if (confirm) {
      // A few confirmation emails per address per day, so the form cannot be used to flood someone's inbox.
      if (isLimited(`confirm-to:${contactKey}`, 3)) {
        fail(
          429,
          'A confirmation email was already sent to this address. Check your inbox and spam folder, or try again tomorrow.',
        )
      }
      const waiting = (db.prepare("SELECT COUNT(*) AS n FROM pending_requests WHERE payload != ''").get() as Row)
        .n as number
      if (waiting >= 300) return fail(429, 'Too many requests right now. Please try again later.')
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

    const title = data.title || `${typeName || 'Commission'} for ${clientName}`

    if (confirm) {
      hit(`confirm-to:${contactKey}`, 24 * 60 * MIN)
      const token = newToken()
      const payload: PendingPayload = {
        clientName,
        clientContact,
        typeName,
        price,
        title,
        description,
        refs,
        images: stored,
        addons,
        terms,
        answers,
        shipping,
      }
      try {
        db.prepare(
          'INSERT INTO pending_requests (token_hash, contact, ip, payload, size, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        ).run(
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

    const { id, code } = insertCommission({
      clientName,
      clientContact,
      typeName,
      title,
      description,
      refs,
      status: 'requested',
      price,
      dueDate: null,
      requestIp: ip,
      addons,
      terms,
      answers,
      shipping,
    })
    insertAttachments(id, stored)
    announceRequest(c, id, { clientName, clientContact, title, description, images: stored, addons, answers, shipping })
    return c.json({ code }, 201)
  })
})
