import type { TypeExample } from './public'

/** A kind of commission the artist offers, with its price and how many are free. */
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
  /** Pictures that show what it looks like, for the request form. */
  examples: TypeExample[]
}
