import { Hono } from 'hono'
import { requestSchema } from '../../shared/schemas/request'
import { answerExtras, confirmationLines, questionsFor, readAnswers } from '../../shared/types'
import { normContact } from '../commissions/clients'
import { insertAttachments, insertCommission, type StoredReference } from '../commissions/commissions'
import { MIN } from '../core/config'
import { db } from '../core/db'
import { fail } from '../core/errors'
import { clientIp, fileName, now, type Row, readUpload, siteUrl } from '../core/http'
import { hit, isLimited, newTrackingCode } from '../core/security'
import { check, takesUpload } from '../core/validate'
import { removeImage, storeReference, withUploadSlot } from '../files/images'
import { looksLikeEmail, mailEnabled } from '../mail/mail'
import { firstName, getSettings, sendTemplate } from '../site/settings'
import { takesRequests } from './away'
import { captchaSiteKey, checkCaptcha } from './captcha'
import { guardOn, noteArrival } from './guard'
import { chosenRights, pickedType } from './picked'
import { availability } from './slots'
import { announceRequest, isBlocked, storePending } from './spam'
import { inspectRequest, openRequests } from './suspicion'
import { heldTurn, turnUsed } from './waitlist'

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
  // The guard asks for that too, while requests are pouring in.
  const confirm = mailEnabled() && (settings.confirmRequests || guardOn(settings))

  return withUploadSlot(async () => {
    const { texts, files } = await readUpload(c)

    // Spam gets an answer that looks like success, and nothing is stored.
    const dropped = () => c.json(confirm ? { confirm: true } : { code: newTrackingCode() }, 201)

    // Honeypot: real visitors never see or fill this field.
    if (texts.website?.trim()) return dropped()

    const data = check(requestSchema, texts)
    const { name: clientName, contact: clientContact, description, refs } = data
    if (!looksLikeEmail(clientContact)) return fail(400, 'Please enter your email address, so I can reply to you.')

    // A slot held for this person in the waitlist queue is theirs: it does not count as taken for them.
    const turn = data.turn ? heldTurn(data.turn) : null
    if (data.turn && !turn)
      return fail(
        403,
        'The slot held for you has run out and went to the next person in line. You can join the waitlist again.',
      )

    const open = availability(settings, true, turn?.id)
    if (open.full) return fail(403, 'All slots are taken right now. Please check back soon.')
    const picked = pickedType(open.types, data)
    const { typeName, typeId, shipping } = picked

    // Answers are checked against the questions as they are now, and kept with their wording.
    let sentAnswers: unknown = {}
    try {
      sentAnswers = data.answers ? JSON.parse(data.answers) : {}
    } catch {
      return fail(400, 'Please answer the questions again.')
    }

    // Only the questions for the chosen type count; answers to others, from switching types, are left out.
    const asked = questionsFor(settings.questions, typeId)
    const read = readAnswers(asked, sentAnswers)
    if ('error' in read) return fail(400, read.error)
    const { answers } = read
    // Other ways to reach them are kept with the answers, where the artist reads everything about the request.
    if (data.handles) answers.push({ question: 'Also reachable at', answer: data.handles })

    // Answers that cost extra are priced here, like the extras, and listed with them.
    const priced = answerExtras(asked, sentAnswers)
    const type = open.types.find((one) => one.id === typeId)
    const agreedLater = type?.onRequest ?? false

    // Usage rights the client chose: one of those on offer, priced from the type's starting price.
    const rights = chosenRights(data.licence, agreedLater ? 0 : (type?.price ?? 0))
    if ('error' in rights) return fail(400, rights.error)
    if (rights.extra) priced.push(rights.extra)

    // A tip, where the artist takes them: listed with the extras, and part of the price.
    const tip = settings.tips ? Math.min(Math.max(0, Math.round(Number(data.tip) || 0)), 10_000_000) : 0
    if (tip > 0) priced.push({ name: 'Tip', qty: 1, amount: tip })

    const more = priced.reduce((sum, extra) => sum + extra.amount, 0)
    const addons = [...picked.addons, ...priced]
    const price = agreedLater || more === 0 ? picked.price : (picked.price ?? 0) + more

    // The terms are kept exactly as they read at this moment, so later edits never change what was agreed.
    let terms: { text: string; acceptedAt: string } | null = null
    const confirmed = confirmationLines(settings.confirmations)
    if (settings.terms.trim() || confirmed.length) {
      if (data.terms !== '1') return fail(400, 'Please read and accept the terms.')
      // What was ticked is part of the record.
      const ticked = confirmed.length ? `Confirmed:\n${confirmed.map((line) => `- ${line}`).join('\n')}` : ''
      terms = { text: [settings.terms.trim(), ticked].filter(Boolean).join('\n\n'), acceptedAt: now() }
    }

    if (captchaSiteKey()) {
      const result = await checkCaptcha(data.captcha, ip)
      if (result === 'unreachable')
        return fail(503, 'The spam check could not be reached. Please try again in a moment.')

      if (result === 'failed') return fail(400, 'The spam check did not pass. Please try it again.')
    }

    if (isBlocked(clientContact, ip)) return dropped()

    // Sent faster than a person can fill the form in: dropped like other spam. The rest is for the artist to judge.
    const { drop, flags } = inspectRequest({ contact: clientContact, description, ip, stamp: data.stamp })
    if (drop) return dropped()

    if (settings.requestLimit > 0 && openRequests(clientContact, ip) >= settings.requestLimit)
      return fail(
        429,
        'You already have requests waiting for an answer. Please wait until the artist has replied to those.',
      )

    const contactKey = normContact(clientContact)
    if (confirm) {
      // A few confirmation emails per address per day, so the form cannot be used to flood someone's inbox.
      if (isLimited(`confirm-to:${contactKey}`, 3)) {
        fail(
          429,
          'A confirmation email was already sent to this address. Check your inbox and your junk or spam folder, or try again tomorrow.',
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
      const about = { clientName, clientContact, typeName, price, title, description, refs, addons, terms, answers }
      const more = { images: stored, shipping, turn: data.turn || undefined, flags, licence: rights.licence }
      const token = storePending({ ...about, ...more }, contactKey, ip)
      noteArrival(c, settings)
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
      flags,
      licence: rights.licence,
      contactConfirmed: false,
    })

    insertAttachments(id, stored)
    noteArrival(c, settings)
    if (data.turn) turnUsed(data.turn)
    announceRequest(c, id, { clientName, clientContact, title, description, images: stored, addons, answers, shipping })

    return c.json({ code }, 201)
  })
})
