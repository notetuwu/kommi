import type { SiteSettings } from './settings'
import type { Status } from './status'

export * from './admin'
export * from './look'
export * from './settings'
export * from './status'

export interface CommissionType {
  id: number
  name: string
  description: string
  price: number
  active: boolean
  sort: number
  /** How many can be open at once. null means no limit. */
  slots: number | null
  /** How many of those are still free. null when there is no limit. */
  slotsLeft: number | null
}

/** A priced extra a client can add to a request. */
export interface Addon {
  id: number
  name: string
  description: string
  /** A fixed amount in cents. */
  price: number
  /** A share of the type's starting price, in percent, added on top of the fixed amount. */
  percent: number
  /** Can be chosen more than once (an extra character, say). */
  multiple: boolean
  active: boolean
}

/** An extra as it was chosen and priced on a request. */
export interface ChosenAddon {
  name: string
  qty: number
  /** For all of them together, in cents. */
  amount: number
}

/** Someone waiting to hear that commissions are open again. */
export interface WaitlistEntry {
  id: number
  email: string
  createdAt: string
  notifiedAt: string | null
}

/** What an artist's update asks of the client, and what they answered. */
export type Approval = 'pending' | 'approved' | 'changes'

export interface Payment {
  id: number
  amount: number
  method: string
  note: string
  paidAt: string
}

export interface Update {
  id: number
  message: string
  createdAt: string
  /** Who wrote it: the artist's update, or the client's reply. */
  author: 'artist' | 'client'
  images: { id: number; width: number; height: number }[]
  /** Set when the update asks the client to approve what it shows. */
  approval: Approval | null
}

export interface Commission {
  id: number
  code: string
  clientName: string
  clientContact: string
  typeName: string
  title: string
  description: string
  refs: string
  status: Status
  price: number | null
  paid: number
  dueDate: string | null
  privateNotes: string
  /** Finished files stay locked for the client until the commission is paid in full. */
  holdFiles: boolean
  /** Client messages the artist has not opened yet. */
  clientUnread: number
  /** Extras chosen on the request. */
  addons: ChosenAddon[]
  /** Deposit due before work starts, in cents. 0 when there is none. */
  deposit: number
  /** The deposit set for this commission alone; null follows the site's standard share. */
  depositOwn: number | null
  /** Rounds of changes included. 0 when they are not counted. */
  revisions: number
  /** The number set for this commission alone; null follows the site's standard. */
  revisionsOwn: number | null
  /** How many times the client has asked for changes so far. */
  revisionsUsed: number
  /** When the client accepted the terms on the request form. */
  termsAcceptedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface Attachment {
  id: number
  name: string
  mime: string
  size: number
  createdAt: string
}

/** A finished file handed over to the client. */
export interface FinishedFile {
  id: number
  name: string
  size: number
  createdAt: string
}

export interface CommissionDetail extends Commission {
  payments: Payment[]
  updates: Update[]
  attachments: Attachment[]
  files: FinishedFile[]
  /** The terms exactly as the client accepted them. */
  termsText: string | null
  /** The client page this commission is grouped under, if any. */
  client: ClientLink | null
  /** The sender's contact or address is on the block list. */
  senderBlocked: boolean
  /** There is a contact or address to block. */
  canBlock: boolean
  /** An existing client with the same contact, offered as a one-click link. Never linked automatically. */
  returningClient: { id: number; name: string; count: number } | null
}

export interface ClientLink {
  id: number
  name: string
  token: string
  count: number
}

/** What a client sees on their own page: all of their commissions. */
export interface ClientPage {
  name: string
  commissions: {
    code: string
    title: string
    typeName: string
    status: Status
    price: number | null
    paid: number
    createdAt: string
  }[]
}

export interface Work {
  id: number
  title: string
  width: number
  height: number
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

export interface Showcase {
  works: Work[]
  reviews: Review[]
}

export interface QueueItem {
  label: string
  typeName: string
  status: Status
}

export interface SiteData {
  /** Nobody has created the owner account yet: every page leads to the setup page. */
  needsSetup: boolean
  settings: SiteSettings
  types: CommissionType[]
  queue: QueueItem[]
  works: Work[]
  reviews: PublicReview[]
  /** Extras clients can add on the request form. */
  addons: Addon[]
  /** Commissions are open, but every slot is taken. */
  full: boolean
  /** Free slots over the whole site. null when there is no overall limit. */
  slotsLeft: number | null
  /** Visitors can ask for an email when commissions open again (needs email set up). */
  waitlist: boolean
  /** Set when PayPal Checkout is configured on the server: tracking pages then take payments directly. */
  paypalClientId: string
  /** Requests need an email address, and only count once the client confirms from their inbox. */
  confirmEmail: boolean
  /** Set when the spam check is configured: the request form then shows it. */
  turnstileSiteKey: string
}

export interface PublicTrack {
  code: string
  clientName: string
  typeName: string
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
  /** Deposit due before work starts, in cents. 0 when there is none. */
  deposit: number
  /** Rounds of changes included (0 when not counted), and how many are used. */
  revisions: number
  revisionsUsed: number
  /** Each payment, for the receipts. */
  payments: Pick<Payment, 'id' | 'amount' | 'method' | 'paidAt'>[]
  termsAcceptedAt: string | null
  termsText: string | null
  /** The artist's own lines for receipts (an address or a tax note). */
  receiptNote: string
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
