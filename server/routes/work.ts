import { Hono } from 'hono'
import { editWorkSchema, workSchema } from '../../shared/schemas/work'
import { getDetail } from '../commissions'
import { fail } from '../errors'
import { type AdminEnv, idParam } from '../http'
import { validate } from '../validate'
import { addWork, editWork, removeWork, runningTimer, startTimer, stopTimer } from '../work'

/** Time spent on commissions. */
export const workApi = new Hono<AdminEnv>()
  .get('/admin/timer', (c) => c.json({ running: runningTimer(c.get('user').id) }))

  .post('/admin/timer/stop', (c) => {
    stopTimer(c.get('user').id)
    return c.json({ running: runningTimer(c.get('user').id) })
  })

  .post('/admin/commissions/:id/timer', (c) => {
    const { id } = getDetail(idParam(c))
    startTimer(c.get('user').id, id)
    return c.json(getDetail(id))
  })

  .post('/admin/commissions/:id/work', validate('json', workSchema), (c) => {
    const { id } = getDetail(idParam(c))
    const { date, minutes } = c.req.valid('json')
    addWork(c.get('user').id, id, date, minutes)
    return c.json(getDetail(id), 201)
  })

  .patch('/admin/commissions/:id/work/:workId', validate('json', editWorkSchema), (c) => {
    const id = idParam(c)
    if (!editWork(id, idParam(c, 'workId'), c.req.valid('json').minutes)) return fail(404, 'Not found.')
    return c.json(getDetail(id))
  })

  .delete('/admin/commissions/:id/work/:workId', (c) => {
    const id = idParam(c)
    if (!removeWork(id, idParam(c, 'workId'))) return fail(404, 'Not found.')
    return c.json(getDetail(id))
  })
