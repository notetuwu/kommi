import type { Addon, CommissionType, Status } from '../../shared/types'

export interface RequestInput {
  name: string
  contact: string
  typeId: number | null
  title: string
  description: string
  refs: string
  website: string
  /** The token from the spam check, when it is switched on. */
  captcha: string
  /** The extras picked, as JSON: { "<id>": quantity }. The server works out what they cost. */
  addons: string
  /** '1' once the terms box is ticked. */
  terms: string
}

export interface CommissionInput {
  clientName: string
  clientContact: string
  typeName: string
  title: string
  description: string
  refs: string
  status: Status
  price: number | null
  dueDate: string | null
  privateNotes: string
  holdFiles: boolean
  /** null follows the site's standard; 0 means none. */
  deposit: number | null
  revisions: number | null
}

export interface PaymentInput {
  amount: number
  method: string
  note: string
  paidAt: string
}

export type TypeInput = Pick<CommissionType, 'name' | 'description' | 'price' | 'active' | 'slots'>
export type AddonInput = Omit<Addon, 'id'>

export interface ReviewInput {
  author: string
  body: string
  rating: number
}
