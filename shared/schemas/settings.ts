import { z } from 'zod'
import { cents, line, optionalCents, orNull, paragraphs, requiredLine, whole } from './common'

/** A switch that keeps its saved state when what was sent is not a yes or no. */
const keep = z.boolean().optional().catch(undefined)
/** A number that keeps its saved value when what was sent is not usable. */
const keepNumber = (min: number, max: number) => z.number().int().min(min).max(max).optional().catch(undefined)

/**
 * The site settings as the Settings page saves them. Saving never fails over one odd value: text is
 * trimmed to length, and a switch or number that makes no sense keeps what was saved before.
 */
export const settingsSchema = z.object({
  artistName: line(60),
  tagline: line(160),
  bio: paragraphs(2000),
  /** Checked by `cleanLinks` in shared/links.ts. */
  links: z.unknown().optional(),
  contact: line(200),
  terms: paragraphs(6000),
  confirmations: paragraphs(20000),
  open: keep,
  showQueue: keep,
  currency: line(3),
  accent: line(7),
  notifyClients: keep,
  confirmRequests: keep,
  paypalMe: line(80),
  watermarkText: line(40),
  heroTitle: line(80),
  showSteps: keep,
  showCredit: keep,
  slots: keepNumber(0, 999),
  waitlistAuto: keep,
  waitlistMode: z.enum(['first', 'queue']).optional().catch(undefined),
  turnHours: keepNumber(1, 168),
  slotsOnAccept: keep,
  requestLimit: keepNumber(0, 20),
  autoGuard: keep,
  depositPercent: keepNumber(0, 100),
  tips: z.boolean().optional(),
  otherWays: z.boolean().optional(),
  revisionRounds: keepNumber(0, 20),
  lateExtras: keep,
  emoteSuggest: keep,
  /** Checked by `cleanQuestions` in shared/questions.ts. */
  questions: z.unknown().optional(),
  /** Checked by `cleanProcesses` in shared/processes.ts. */
  processes: z.unknown().optional(),
  /** Checked by `cleanDemo` in shared/demo.ts. */
  demo: z.unknown().optional(),
  /** Checked value by value by `cleanLook` in shared/look.ts. */
  look: z.unknown().optional(),
})

/** The saved themes, as one list. Checked entry by entry by `cleanThemes` in shared/themes.ts. */
export const themesSchema = z.object({ themes: z.array(z.unknown()).max(40) })

/** The link to a 7TV emote set or profile, or a set's id. */
export const emoteLinkSchema = z.object({ link: requiredLine(200, 'Paste the link to your 7TV emote set.') })

/** A day of the year as month and day ('12-01'), or nothing. */
const dayOfYear = z.string().regex(/^((0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01]))?$/, 'Pick a day.')

/** The part of the year an emote set is used in; both empty for all year. */
export const emoteSeasonSchema = z.object({ from: dayOfYear, to: dayOfYear })

/** An added language: its name, and its texts as uploaded (checked by `cleanTexts` in shared/languages.ts). */
export const languageSchema = z.object({
  name: requiredLine(40, 'Give the language its name, as its speakers write it.'),
  texts: z.unknown(),
})

/** A kind of work to start from (shared/work-kinds.ts). */
/** A kind of work to take on: instead of the site's current one, or next to it (see server/site/work-kinds.ts). */
export const workKindSchema = z.object({ kind: line(20), mode: z.enum(['replace', 'add']).catch('replace') })

/** A commission type on offer. */
export const typeSchema = z.object({
  name: requiredLine(80, 'Give the type a name.'),
  description: paragraphs(400),
  price: cents('Price'),
  /** The price is agreed after the request; the starting price is then not shown. */
  onRequest: z.boolean().optional(),
  active: z.boolean().optional(),
  /** How many can be open at once; empty for no limit. */
  slots: orNull(whole(0, 999, 0)),
  /** The shipping fee for a type that ships a physical item; empty when nothing is shipped. */
  shipping: optionalCents('Shipping'),
})

export type TypeInput = z.input<typeof typeSchema>

/** A priced extra for the request form. */
export const addonSchema = z.object({
  name: requiredLine(80, 'Give the extra a name.'),
  description: line(200),
  prompt: line(120),
  price: cents('Price').optional(),
  percent: whole(0, 500, 0).optional(),
  multiple: z.boolean().optional(),
  active: z.boolean().optional(),
  /** Ids of the types it is for; none means all of them. */
  types: z.array(z.number().int().positive()).max(100).optional(),
})

export type AddonInput = z.input<typeof addonSchema>

export const receiptNoteSchema = z.object({ note: paragraphs(600) })

/** Which of the two background pictures is meant; anything but 'dark' is the light one. */
export const modeQuerySchema = z.object({ mode: z.string().optional() })

/** The year of the income records; left out for the current one. */
export const yearQuerySchema = z.object({ year: z.string().optional() })
