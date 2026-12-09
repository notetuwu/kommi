import type { LoyaltyProgress, Reward, RewardState, Stamp } from '../../shared/types'
import { t } from '../i18n'
import { formatDate, money } from '../lib'

/** A reward in a few words: the gift, or the discount with its note. */
export function rewardLabel(reward: Reward, currency: string): string {
  if (reward.kind === 'gift') return reward.text

  const discount =
    reward.kind === 'percent'
      ? t('loyalty.percent', { value: reward.value })
      : t('loyalty.amount', { amount: money(reward.value, currency) })

  return reward.text ? `${discount} · ${reward.text}` : discount
}

/** The next reward still to collect on the card being filled, and how many points it is away. */
export function nextReward({ rewards, filled }: LoyaltyProgress): { reward: Reward; away: number } | null {
  const next = rewards.find((reward) => reward.state === 'locked' && reward.at > filled)

  return next ? { reward: next, away: next.at - filled } : null
}

/** A reward on a card, with how it stands for this client when there is one. */
export type PointReward = Reward & { state?: RewardState['state'] }

/**
 * What pointing at a point of the card tells: the commission that earned it (or that this one will),
 * and the reward on it with whether it is ready or used. Empty for a plain point still to collect.
 */
export function pointNote(
  state: ReturnType<typeof pointState>,
  stamp: Stamp | undefined,
  reward: PointReward | undefined,
  currency: string,
): string[] {
  const lines: string[] = []

  if (state === 'stamped' && stamp) lines.push(...stampLines(stamp))
  if (state === 'coming') lines.push(t('loyalty.thisOne'))
  if (reward) lines.push(rewardWithState(reward, currency))

  return lines
}

/** What a collected point was for. A title the server does not share is left out; the date is enough then. */
function stampLines(stamp: Stamp): string[] {
  const date = formatDate(stamp.finishedAt)
  if (stamp.added) return [stamp.title || t('loyalty.added'), t('loyalty.addedOn', { date })]

  return [stamp.title, t('loyalty.finished', { date })].filter(Boolean)
}

function rewardWithState(reward: PointReward, currency: string): string {
  const label = rewardLabel(reward, currency)
  if (reward.state === 'ready') return `${label} · ${t('loyalty.ready')}`
  if (reward.state === 'used') return `${label} · ${t('loyalty.used')}`

  return label
}

/** What a point on the card shows: collected, coming with this commission, or still empty. */
export function pointState(point: number, filled: number, coming: number): 'stamped' | 'coming' | 'open' {
  if (point <= filled) return 'stamped'
  if (point <= filled + coming) return 'coming'

  return 'open'
}
