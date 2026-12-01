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
}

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
}
