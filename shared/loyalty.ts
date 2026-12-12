/* The loyalty card: clients collect points with every finished commission, and get rewards on the way.
   Points belong to an email address and a card, so they follow a client from one commission to the next
   on the same card. The artist can have several cards, and puts each commission on one of them. */

/** gift: something described in words. percent: a share off the price. amount: a fixed sum off, in cents. */
export type RewardKind = 'gift' | 'percent' | 'amount'

/** What a client gets once a card has `at` points on it. */
export interface Reward {
  at: number
  kind: RewardKind
  /** The percent, or the amount in cents. Not used for a gift. */
  value: number
  /** What the gift is, or a note on the discount ("on your next commission"). */
  text: string
}

export interface Loyalty {
  /** Never used again once the card is deleted. The first card of the settings is the standard one. */
  id: number
  on: boolean
  /** What the card is called on the client's page. */
  name: string
  /** commission: points for each finished commission. spent: one point for each `perAmount` spent. */
  earn: 'commission' | 'spent'
  perCommission: number
  /** In cents. */
  perAmount: number
  /** How many points fill one card. */
  size: number
  /** A full card is followed by a new, empty one. Without this, it stays full. */
  repeat: boolean
  rewards: Reward[]
  /** tracker: a plain row of points. card: a card to collect stamps on, with its own picture. */
  style: 'tracker' | 'card'
  /** What a collected point looks like: a tick, the site's icon, or a picture of the artist's own. */
  stamp: 'tick' | 'icon' | 'own'
  /** The key of that own picture. '' for none. */
  stampImage: string
  /** The key of the card's own picture. '' for the site's colours. */
  picture: string
  /** How far the picture is zoomed in, in percent (100: it just fills the card), and which part of it shows. */
  pictureZoom: number
  pictureX: number
  pictureY: number
  /** How much the picture is darkened, in percent, so stamps and writing stand out on it. */
  pictureDim: number
  /** The card's name and the artist's name are written on the card. Off when the picture has them. */
  showName: boolean
}

export const MAX_CARD = 30

export const DEFAULT_LOYALTY: Loyalty = {
  id: 1,
  on: false,
  name: 'Loyalty card',
  earn: 'commission',
  perCommission: 1,
  perAmount: 1000,
  size: 10,
  repeat: true,
  rewards: [],
  style: 'card',
  stamp: 'tick',
  stampImage: '',
  picture: '',
  pictureZoom: 100,
  pictureX: 50,
  pictureY: 50,
  pictureDim: 0,
  showName: true,
}

/** Stored settings with anything missing or out of range put right, and rewards that fit on the card. */
export function cleanLoyalty(stored: Partial<Loyalty> | null | undefined): Loyalty {
  const next = { ...DEFAULT_LOYALTY, ...stored }
  const size = Math.min(MAX_CARD, Math.max(2, Math.round(next.size) || DEFAULT_LOYALTY.size))
  const rewards = (Array.isArray(next.rewards) ? next.rewards : [])
    .filter((reward) => reward.at >= 1 && reward.at <= size)
    .sort((a, b) => a.at - b.at)

  const within = (value: number, min: number, max: number, standard: number) =>
    Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : standard

  return {
    ...next,
    id: Number.isInteger(next.id) && next.id > 0 ? next.id : DEFAULT_LOYALTY.id,
    size,
    rewards,
    pictureZoom: within(next.pictureZoom, 100, 300, 100),
    pictureX: within(next.pictureX, 0, 100, 50),
    pictureY: within(next.pictureY, 0, 100, 50),
    pictureDim: within(next.pictureDim, 0, 80, 0),
  }
}

/** A reward as it stands for one client: still to collect, ready to use, or used. */
export interface RewardState extends Reward {
  /** Which card it is on, from 1. */
  round: number
  state: 'locked' | 'ready' | 'used'
}

/** Everything needed to draw a card. */
export type CardLook = Pick<
  Loyalty,
  | 'name'
  | 'size'
  | 'rewards'
  | 'style'
  | 'stamp'
  | 'stampImage'
  | 'picture'
  | 'pictureZoom'
  | 'pictureX'
  | 'pictureY'
  | 'pictureDim'
  | 'showName'
>

export const lookOf = (card: Loyalty): CardLook => {
  const { name, size, rewards, style, stamp, stampImage, showName } = card
  const { picture, pictureZoom, pictureX, pictureY, pictureDim } = card

  return {
    name,
    size,
    rewards,
    style,
    stamp,
    stampImage,
    picture,
    pictureZoom,
    pictureX,
    pictureY,
    pictureDim,
    showName,
  }
}

/** What a collected point was for: the commission that earned it, or a point the artist added by hand. */
export interface Stamp {
  /** The commission's title, or the artist's note on an added point (which may be empty). */
  title: string
  /** When the commission was finished, or the point added. */
  finishedAt: string
  /** Added by the artist by hand, not earned with a commission. */
  added?: boolean
}

/** One card of a client's: the one being filled, or a full one from before. */
export interface CardState {
  round: number
  filled: number
  rewards: RewardState[]
  /** One for each collected point, in order. */
  stamps: Stamp[]
}

/** One client's card, as their tracking page and the artist see it. */
export interface LoyaltyProgress {
  /** Every card so far, from the first; the last is the one being filled. */
  cards: CardState[]
  look: CardLook
  /** Points collected over all cards. */
  total: number
  /** The card being filled, from 1. */
  round: number
  /** Points on that card. */
  filled: number
  /** Points this commission adds once it is finished. 0 when it is finished or adds none. */
  coming: number
  /** The rewards of the card being filled. */
  rewards: RewardState[]
  /** Rewards collected and not used yet, from this card and earlier ones. */
  ready: RewardState[]
}

/** What makes two rewards the same one, wherever on the card they sit. */
export const rewardKey = ({ kind, value, text }: Pick<Reward, 'kind' | 'value' | 'text'>) =>
  JSON.stringify([kind, value, text.trim()])
