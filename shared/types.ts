import type { LicenceOnCommission } from './licences'
import type { Answer } from './questions'
import type { Status } from './status'
import type { Flag } from './suspicion'
import type { Update } from './updates'

export * from './about'
export * from './admin'
export * from './away'
export * from './demo'
export * from './emotes'
export * from './languages'
export * from './licences'
export * from './look'
export * from './processes'
export * from './public'
export * from './questions'
export * from './settings'
export * from './status'
export * from './steps'
export * from './stream'
export * from './suspicion'
export * from './themes'
export * from './updates'
export * from './work-kinds'

export interface CommissionType {
  id: number
  name: string
  description: string
  price: number
  /** The price is agreed with each client after their request; no starting price is shown. */
  onRequest: boolean
  active: boolean
  sort: number
  /** How many can be open at once. null means no limit. */
  slots: number | null
  /** It ships a physical item, for this fee in cents. null: nothing is shipped. */
  shipping: number | null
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
  /** The type they wait for; null for any, when the whole site was closed or full. */
  typeId: number | null
  typeName: string
  createdAt: string
  notifiedAt: string | null
  /** In the queue: a slot is held for them until then. */
  turnUntil: string | null
  /** They opened the link in their inbox; until then they are not in line. */
  confirmed: boolean
  /** Why this place looks suspicious; empty when nothing does. */
  flags: Flag[]
}

export interface Payment {
  id: number
  amount: number
  method: string
  note: string
  paidAt: string
}

export interface Commission {
  id: number
  /** Why the request looks suspicious; empty when nothing does. */
  flags: Flag[]
  code: string
  clientName: string
  clientContact: string
  typeName: string
  /** Id of the process (set of stages) its type follows; see shared/processes.ts. */
  process: string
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
  /** Where it ships to; only the artist sees this. Empty when nothing is shipped. */
  shippingAddress: string
  /** What shipping cost, in cents, included in the price. null when nothing is shipped. */
  shippingFee: number | null
  /** The tracking number or link, and when it was sent. */
  tracking: string
  shippedAt: string | null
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
