import { Hono } from 'hono'
import { applyRewardSchema, changePointsSchema, commissionCardSchema } from '../../shared/schemas/loyalty'
import { getDetail, touch } from '../commissions/commissions'
import { fail } from '../core/errors'
import { type AdminEnv, idParam } from '../core/http'
import { validate } from '../core/validate'
import { commissionCard, setCommissionCard } from './cards'
import { loyaltyKey } from './loyalty'
import { applyReward, loyaltyOnCommission, undoReward } from './rewards'
import { changePoints, removePointsChange } from './stamps'

/** The client's card on one commission: which card it is, the rewards used on it, and points changed by hand. */
export const commissionLoyaltyApi = new Hono<AdminEnv>()
  .get('/admin/commissions/:id/loyalty', (c) => c.json(loyaltyOnCommission(getDetail(idParam(c)))))

  .post('/admin/commissions/:id/loyalty', validate('json', applyRewardSchema), (c) => {
    const { round, at } = c.req.valid('json')
    applyReward(getDetail(idParam(c)), round, at)

    return c.json(loyaltyOnCommission(getDetail(idParam(c))))
  })

  /** Puts the commission on another card. Its points go with it, since they are counted. */
  .put('/admin/commissions/:id/loyalty/card', validate('json', commissionCardSchema), (c) => {
    const cm = getDetail(idParam(c))
    setCommissionCard(cm.id, c.req.valid('json').card)
    touch(cm.id)

    return c.json(loyaltyOnCommission(getDetail(cm.id)))
  })

  /** Points added or taken off by hand, for the client of this commission, on this commission's card. */
  .post('/admin/commissions/:id/loyalty/points', validate('json', changePointsSchema), (c) => {
    const cm = getDetail(idParam(c))
    const key = loyaltyKey(cm.clientContact)
    if (!key) return fail(400, 'Points belong to an email address, and this commission has none.')
    const { points, note } = c.req.valid('json')
    changePoints(key, commissionCard(cm.id).id, points, note)

    return c.json(loyaltyOnCommission(cm))
  })

  .delete('/admin/commissions/:id/loyalty/points/:change', (c) => {
    const cm = getDetail(idParam(c))
    if (!removePointsChange(loyaltyKey(cm.clientContact), commissionCard(cm.id).id, idParam(c, 'change'))) {
      return fail(404, 'That change was not made for this client on this card.')
    }

    return c.json(loyaltyOnCommission(cm))
  })

  .delete('/admin/commissions/:id/loyalty/:used', (c) => {
    const notice = undoReward(getDetail(idParam(c)), idParam(c, 'used'))
    const loyalty = loyaltyOnCommission(getDetail(idParam(c)))

    return c.json(loyalty && notice ? { ...loyalty, notice } : loyalty)
  })
