import type { LoyaltyInput } from '../../shared/schemas/loyalty'
import { client, send } from './client'

const { admin } = client
const id = (value: number) => ({ id: String(value) })

/** The loyalty card: its settings and picture, and the rewards used on a commission. */
export const loyaltyApi = {
  loyalty: () => send(admin.loyalty.$get()),
  saveLoyalty: (input: LoyaltyInput) => send(admin.loyalty.$put({ json: input })),
  uploadCardPicture: (image: File) => send(admin.loyalty.picture.$post({ form: { images: [image] } })),
  removeCardPicture: () => send(admin.loyalty.picture.$delete()),
  uploadStampImage: (image: File) => send(admin.loyalty.stamp.$post({ form: { images: [image] } })),
  removeStampImage: () => send(admin.loyalty.stamp.$delete()),

  commissionLoyalty: (commissionId: number) => send(admin.commissions[':id'].loyalty.$get({ param: id(commissionId) })),
  applyReward: (commissionId: number, round: number, at: number) =>
    send(admin.commissions[':id'].loyalty.$post({ param: id(commissionId), json: { round, at } })),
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
