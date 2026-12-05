import type { LicenceOnCommission } from './licences'
import type { Answer } from './questions'
import type { Status } from './status'

export * from './about'
export * from './admin'
export * from './away'
export * from './emotes'
export * from './licences'
export * from './look'
export * from './public'
export * from './questions'
export * from './settings'
export * from './status'
export * from './steps'
export * from './stream'
export * from './themes'
export * from './work-kinds'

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
  /** Ids of the types it is for. None means all of them. */
  types: number[]
}

/** Whether an extra can be had with a type. `typeId` is null for a commission without one. */
export const addonFits = (addon: Pick<Addon, 'types'>, typeId: number | null): boolean =>
  addon.types.length === 0 || (typeId !== null && addon.types.includes(typeId))

/** An extra a client asked for while the commission was running. */
export interface ExtraRequest {
  id: number
  name: string
  qty: number
  /** For all of them together, in cents. */
  amount: number
  status: 'pending' | 'accepted' | 'declined'
  createdAt: string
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

/** A spot a client marked on a preview picture, with what to change there. */
export interface Pin {
  id: number
  imageId: number
  number: number
  /** Where it is: shares of the picture's width and height, from 0 to 1. */
  x: number
  y: number
  note: string
  /** Ticked off by the artist. */
  done: boolean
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
  /** What the client marked on the pictures when asking for changes. */
  pins: Pin[]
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
  /** Answers to the artist's own questions on the request form. */
  answers: Answer[]
  /** Name, title and previews may be shown on stream. */
  streamShow: boolean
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
  licence: LicenceOnCommission | null
  payments: Payment[]
  updates: Update[]
  attachments: Attachment[]
  files: FinishedFile[]
  /** Extras the client asked for later, without the accepted ones. */
  extraRequests: ExtraRequest[]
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
