import type { Away } from './away'
import type { LanguageInfo } from './languages'
import type { Licence, LicenceOnCommission } from './licences'
import type { LoyaltyProgress } from './loyalty'
import type { SiteSettings } from './settings'
import type { Status } from './status'
import type { Addon, ChosenAddon, CommissionType, ExtraRequest, FinishedFile, Payment, Update } from './types'

/* What the public pages are sent: the home page, a client's own page and the tracking page. */

/** What a client sees on their own page: all of their commissions. */
export interface ClientPage {
  name: string
  commissions: {
    code: string
    title: string
    typeName: string
    process: string
    status: Status
    price: number | null
    paid: number
    createdAt: string
  }[]
}

/** An example picture of a commission type. Its picture is served like a piece of the portfolio. */
export interface TypeExample {
  id: number
  width: number
  height: number
}

export interface Work {
  id: number
  title: string
  width: number
  height: number
  createdAt: string
  /** Its place in the portfolio, shared with recordings and videos: lower comes first. */
  sort: number
  /** Starred to be shown at the top of the home page. */
  featured: boolean
  /** The tab of the gallery page it is shown under, or null for past work on the front page. */
  tab: number | null
}

/** A tab of the gallery page, such as fanart or personal work. They come in the artist's order. */
export interface GalleryTab {
  id: number
  name: string
}

/** The gallery page: its tabs that have pieces, in the artist's order, and those pieces. */
export interface PublicGallery {
  tabs: GalleryTab[]
  works: Work[]
  media: ShowcaseMedia[]
}

export interface Review {
  id: number
  author: string
  body: string
  rating: number
  approved: boolean
  /** Left by a client from their tracking page, as opposed to added by the artist. */
  fromClient: boolean
  createdAt: string
}

export type PublicReview = Pick<Review, 'id' | 'author' | 'body' | 'rating'>

/** A sound or video piece shown next to the picture gallery. */
export interface ShowcaseMedia {
  id: number
  title: string
  kind: 'audio' | 'video'
  createdAt: string
  sort: number
  featured: boolean
  tab: number | null
}

export interface Showcase {
  works: Work[]
  media: ShowcaseMedia[]
  tabs: GalleryTab[]
  reviews: Review[]
}

export interface QueueItem {
  label: string
  typeName: string
  process: string
  status: Status
}

export interface SiteData {
  /** Nobody has created the owner account yet: every page leads to the setup page. */
  needsSetup: boolean
  settings: SiteSettings
  types: CommissionType[]
  queue: QueueItem[]
  /** Pictures on the front page: past work without a tab, and the highlights. */
  works: Work[]
  /** Sound and video pieces on the front page. */
  media: ShowcaseMedia[]
  /** The gallery page has something to show; its pieces are loaded with the page. */
  gallery: boolean
  reviews: PublicReview[]
  /** Extras clients can add on the request form. */
  addons: Addon[]
  /** The usage rights a client chooses from on the request form. */
  licences: Licence[]
  /** Requests are taken right now, slots aside: commissions are open and the artist is not away. */
  taking: boolean
  /** Time off that is planned or running. */
  away: Away | null
  /** Commissions are open, but every slot is taken. */
  full: boolean
  /** Free slots over the whole site. null when there is no overall limit. */
  slotsLeft: number | null
  /** Visitors can ask for an email when commissions open again (needs email set up). */
  waitlist: boolean
  /** Set when PayPal Checkout is configured on the server: tracking pages then take payments directly. */
  paypalClientId: string
  /** Card payments through Stripe are set up. */
  stripe: boolean
  /** Requests need an email address, and only count once the client confirms from their inbox. */
  confirmEmail: boolean
  /** When this was sent, signed by the server; the request form sends it back, to tell how long it was open. */
  formStamp: string
  /** Languages the artist added, for the language menu. */
  languages: LanguageInfo[]
  /** Set when the spam check is configured: the request form then shows it. */
  turnstileSiteKey: string
}

export interface PublicTrack {
  code: string
  clientName: string
  typeName: string
  /** Id of the process (set of stages) its type follows. */
  process: string
  title: string
  status: Status
  price: number | null
  paid: number
  dueDate: string | null
  createdAt: string
  updates: Update[]
  /** Finished and not reviewed yet: the client may leave a review. */
  canReview: boolean
  files: FinishedFile[]
  /** There are finished files, but they unlock only once the commission is paid in full. */
  filesLocked: boolean
  addons: ChosenAddon[]
  /** Extras that can still be asked for. Empty while the artist has that switched off. */
  extrasOffered: Addon[]
  /** Extras asked for later that are waiting for an answer or were declined. */
  extraRequests: ExtraRequest[]
  /** Deposit due before work starts, in cents. 0 when there is none. */
  deposit: number
  /** Rounds of changes included (0 when not counted), and how many are used. */
  revisions: number
  revisionsUsed: number
  /** Each payment, for the receipts. */
  payments: Pick<Payment, 'id' | 'amount' | 'method' | 'paidAt'>[]
  termsAcceptedAt: string | null
  termsText: string | null
  /** Usage rights, once the piece is finished and paid. */
  rights: LicenceOnCommission | null
  /** The artist's own lines for receipts (an address or a tax note). */
  receiptNote: string
  /** For a physical item: the shipping fee in the price, and when it went out with which tracking. */
  shipping: { fee: number | null; shippedAt: string | null; tracking: string } | null
  /** The client's loyalty card, while the artist has one and the commission is accepted. */
  loyalty: LoyaltyProgress | null
}

/** Payments received in one year, for the artist's own records. */
export interface Income {
  /** Every year with at least one payment, newest first. */
  years: number[]
  year: number
  total: number
  count: number
  /** All twelve months, `month` as YYYY-MM. */
  months: { month: string; total: number; count: number }[]
  /** Who paid, biggest first. */
  clients: { name: string; total: number; count: number }[]
}
