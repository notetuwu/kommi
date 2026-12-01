import type { CommissionType, Status } from '../../shared/types'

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
}

export interface PaymentInput {
  amount: number
  method: string
  note: string
  paidAt: string
}

export type TypeInput = Pick<CommissionType, 'name' | 'description' | 'price' | 'active'>

export interface ReviewInput {
  author: string
  body: string
  rating: number
}
