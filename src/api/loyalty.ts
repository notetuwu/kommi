import type { LoyaltyInput } from '../../shared/schemas/loyalty'
import { client, send } from './client'

const { admin } = client
const id = (value: number) => ({ id: String(value) })
const card = (value: number) => ({ card: String(value) })

/** The loyalty cards: their settings and pictures, and the card of a commission with the rewards used on it. */
export const loyaltyApi = {
  loyalty: () => send(admin.loyalty.$get()),
  addLoyaltyCard: (name: string) => send(admin.loyalty.cards.$post({ json: { name } })),
  saveLoyalty: (cardId: number, input: LoyaltyInput) =>
    send(admin.loyalty.cards[':card'].$put({ param: card(cardId), json: input })),
  deleteLoyaltyCard: (cardId: number) => send(admin.loyalty.cards[':card'].$delete({ param: card(cardId) })),
  uploadCardPicture: (cardId: number, image: File) =>
    send(admin.loyalty.cards[':card'].picture.$post({ param: card(cardId), form: { images: [image] } })),
  removeCardPicture: (cardId: number) => send(admin.loyalty.cards[':card'].picture.$delete({ param: card(cardId) })),
  uploadStampImage: (cardId: number, image: File) =>
    send(admin.loyalty.cards[':card'].stamp.$post({ param: card(cardId), form: { images: [image] } })),
  removeStampImage: (cardId: number) => send(admin.loyalty.cards[':card'].stamp.$delete({ param: card(cardId) })),

  commissionLoyalty: (commissionId: number) => send(admin.commissions[':id'].loyalty.$get({ param: id(commissionId) })),
  applyReward: (commissionId: number, round: number, at: number) =>
    send(admin.commissions[':id'].loyalty.$post({ param: id(commissionId), json: { round, at } })),
  setCommissionCard: (commissionId: number, cardId: number) =>
    send(admin.commissions[':id'].loyalty.card.$put({ param: id(commissionId), json: { card: cardId } })),
  changePoints: (commissionId: number, points: number, note: string) =>
    send(admin.commissions[':id'].loyalty.points.$post({ param: id(commissionId), json: { points, note } })),
  removePointsChange: (commissionId: number, changeId: number) =>
    send(
      admin.commissions[':id'].loyalty.points[':change'].$delete({
        param: { ...id(commissionId), change: String(changeId) },
      }),
    ),
  undoReward: (commissionId: number, usedId: number) =>
    send(admin.commissions[':id'].loyalty[':used'].$delete({ param: { ...id(commissionId), used: String(usedId) } })),
}

export const cardPictureUrl = (key: string) => `/api/public/loyalty-picture/${key}`
export const stampImageUrl = (key: string) => `/api/public/loyalty-stamp/${key}`
