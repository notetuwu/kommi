import { z } from 'zod'
import { MAX_CARD } from '../loyalty'
import { cents, line } from './common'

const rewardSchema = z
  .object({
    at: z.number().int().min(1).max(MAX_CARD),
    kind: z.enum(['gift', 'percent', 'amount']),
    value: z.number().int().min(0).max(100_000_000),
    text: line(120),
  })
  .refine((reward) => reward.kind !== 'gift' || reward.text.length > 0, 'Write what the gift is.')
  .refine((reward) => reward.kind !== 'percent' || (reward.value >= 1 && reward.value <= 100), {
    message: 'A discount is between 1 and 100 percent.',
  })
  .refine((reward) => reward.kind !== 'amount' || reward.value > 0, 'Enter how much is taken off.')

export const loyaltySchema = z
  .object({
    on: z.boolean(),
    name: line(40).transform((value) => value || 'Loyalty card'),
    earn: z.enum(['commission', 'spent']),
    perCommission: z.number().int().min(1, 'Give at least 1 point per commission.').max(10),
    perAmount: cents('The amount for one point').refine((value) => value >= 100, 'One point needs at least 1.00.'),
    size: z
      .number()
      .int()
      .min(2, 'A card has at least 2 points.')
      .max(MAX_CARD, `A card has at most ${MAX_CARD} points.`),
    repeat: z.boolean(),
    rewards: z.array(rewardSchema).max(MAX_CARD),
    style: z.enum(['tracker', 'card']),
    stamp: z.enum(['tick', 'icon', 'own']),
    stampImage: z.string().regex(/^([a-f0-9]{16})?$/),
    picture: z.string().regex(/^([a-f0-9]{16})?$/),
    pictureZoom: z.number().int().min(100).max(300),
    pictureX: z.number().int().min(0).max(100),
    pictureY: z.number().int().min(0).max(100),
    pictureDim: z.number().int().min(0).max(80),
    showName: z.boolean(),
  })
  .refine((card) => card.rewards.every((reward) => reward.at <= card.size), {
    message: 'A reward sits on a point the card does not have. Make the card bigger or move the reward.',
  })
  .refine((card) => new Set(card.rewards.map((reward) => reward.at)).size === card.rewards.length, {
    message: 'Two rewards sit on the same point. Give each its own.',
  })

export type LoyaltyInput = z.input<typeof loyaltySchema>

/** A new card: a name, and the standard settings, switched off. */
export const newCardSchema = z.object({
  name: line(40).refine((name) => name.length > 0, 'Give the card a name.'),
})

/** The card a commission is on. */
export const commissionCardSchema = z.object({ card: z.number().int().min(1) })

/** Points added (positive) or taken off (negative) by hand, with a note the client sees. */
export const changePointsSchema = z.object({
  points: z
    .number()
    .int()
    .min(-100)
    .max(100)
    .refine((points) => points !== 0, 'Add or take off at least one point.'),
  note: line(80),
})

/** A reward used on a commission: which card it is on, and which point. */
export const applyRewardSchema = z.object({
  round: z.number().int().min(1).max(10_000),
  at: z.number().int().min(1).max(MAX_CARD),
})
