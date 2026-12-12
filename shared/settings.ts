import { DEFAULT_DEMO, type DemoCard } from './demo'
import type { SiteLink } from './links'
import { DEFAULT_LOOK, type Look } from './look'
import { DEFAULT_PROCESSES, type Process } from './processes'
import type { Question } from './questions'

export interface SiteSettings {
  artistName: string
  tagline: string
  bio: string
  /** Buttons to the artist's socials, shop and so on, shown with the "about" text. */
  links: SiteLink[]
  contact: string
  terms: string
  /** Things a client confirms with a tick before they can write their request, one per line. */
  confirmations: string
  open: boolean
  showQueue: boolean
  currency: string
  accent: string
  /** Email clients (when their contact is an email address) as their commission moves along. */
  notifyClients: boolean
  /** New requests must be confirmed from the client's inbox before they reach the artist. Needs email set up. */
  confirmRequests: boolean
  /** PayPal.me username. When set, tracking pages show a pay link (PayPal Checkout, when set up, replaces it). */
  paypalMe: string
  /** Text stamped across preview images in updates. Empty means the artist name. */
  watermarkText: string
  /** Replaces the home page's main heading. Empty shows the standard one, in the visitor's language. */
  heroTitle: string
  /** Show the "How it works" steps on the home page. */
  showSteps: boolean
  /** Show "Made with ♥ using Kommi" in the footer. */
  showCredit: boolean
  /** How many commissions can be open at once over the whole site. 0 means no limit. */
  slots: number
  /** Email the waitlist by itself whenever commissions are switched from closed to open. */
  waitlistAuto: boolean
  /**
   * When a slot frees up for people on the waitlist. first: everyone waiting is told at once, and whoever
   * is quickest gets it. queue: the first in line gets the slot held for them for `turnHours`, then the next.
   */
  waitlistMode: 'first' | 'queue'
  turnHours: number
  /** A request takes its slot only once it is accepted, so fake requests cannot make the site look full. */
  slotsOnAccept: boolean
  /** How many unanswered requests one person (by contact or network) can have at once. 0 means no limit. */
  requestLimit: number
  /** When requests pour in, the site makes them confirm by email for a while by itself (server/requests/guard.ts). */
  autoGuard: boolean
  /** Share of the price due as a deposit before work starts, in percent. 0 means no deposit. */
  depositPercent: number
  /** Clients can add a tip when they pay online. */
  tips: boolean
  /** The tracking page offers to find another way to pay, for clients none of the set up ones work for. */
  otherWays: boolean
  /** Rounds of changes included in a commission. 0 means they are not counted. */
  revisionRounds: number
  /** Clients can ask for extras while their commission is running. */
  lateExtras: boolean
  /** While someone types where emotes work, matching emotes are offered in a small list. */
  emoteSuggest: boolean
  /** The artist's own questions on the request form. */
  questions: Question[]
  /** The working stages: what they are called and which are used, for each kind of work offered. */
  processes: Process[]
  /** The example card at the top of the home page. */
  demo: DemoCard
  look: Look
}

/** The lines of `confirmations` that say something. */
export const confirmationLines = (text: string): string[] =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

export const DEFAULT_SETTINGS: SiteSettings = {
  artistName: 'Your name',
  tagline: 'Custom illustrations, drawn with care.',
  bio: '',
  links: [],
  contact: '',
  terms: '',
  confirmations: '',
  open: true,
  showQueue: true,
  currency: 'USD',
  accent: '#b8456b',
  notifyClients: true,
  confirmRequests: true,
  paypalMe: '',
  watermarkText: '',
  heroTitle: '',
  showSteps: true,
  showCredit: true,
  slots: 0,
  waitlistAuto: true,
  waitlistMode: 'first',
  turnHours: 24,
  slotsOnAccept: false,
  requestLimit: 0,
  autoGuard: false,
  depositPercent: 0,
  tips: true,
  otherWays: true,
  revisionRounds: 0,
  lateExtras: true,
  emoteSuggest: true,
  questions: [],
  processes: DEFAULT_PROCESSES,
  demo: DEFAULT_DEMO,
  look: DEFAULT_LOOK,
}
