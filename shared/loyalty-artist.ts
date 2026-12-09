/* What the artist sees of a client's loyalty card on a commission. */
import type { LoyaltyProgress, Reward } from './loyalty'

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
  progress: LoyaltyProgress
  usedHere: UsedReward[]
  /** The points the artist changed by hand for this client, oldest first. */
  changes: PointsChange[]
  /** Something the artist should know after the last change, such as a price left as it was. */
  notice?: string
}
