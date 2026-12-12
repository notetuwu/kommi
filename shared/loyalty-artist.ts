/* What the artist sees of the loyalty cards: in the settings, and of a client's card on a commission. */
import type { Loyalty, LoyaltyProgress, Reward } from './loyalty'

/** How many cards an artist can have, such as one for businesses and one for independent clients. */
export const MAX_CARDS = 12

/** Every card, the standard one first, as Settings -> Loyalty card shows them. */
export interface LoyaltyCards {
  cards: Loyalty[]
  /** How many commissions are on each card, by the card's id. */
  commissions: Record<string, number>
}

/** A card to put a commission on. */
export interface CardChoice {
  id: number
  name: string
  on: boolean
}

/** Points the artist added to (positive) or took off (negative) a client's card by hand. */
export interface PointsChange {
  id: number
  points: number
  note: string
  createdAt: string
}

/** A reward the artist used on a commission. */
export interface UsedReward extends Reward {
  id: number
  /** What was taken off the price, in cents. */
  discount: number
}

/** What the artist sees on a commission: the client's card, and what was used on this commission. */
export interface LoyaltyOnCommission {
  /** The card this commission is on. */
  card: number
  /** Every card the commission could be on, the standard one first. */
  cards: CardChoice[]
  progress: LoyaltyProgress
  usedHere: UsedReward[]
  /** The points the artist changed by hand for this client on this card, oldest first. */
  changes: PointsChange[]
  /** Something the artist should know after the last change, such as a price left as it was. */
  notice?: string
}
