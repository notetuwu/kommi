import { isIP } from 'node:net'
import { Hono } from 'hono'
import { blockSchema } from '../../shared/schemas/spam'
import { normContact } from '../commissions/clients'
import { db } from '../core/db'
import { type AdminEnv, idParam } from '../core/http'
import { validate } from '../core/validate'
import { addBlock, allBlocks } from './spam'

/** The list of blocked senders. */
export const blockApi = new Hono<AdminEnv>()
  .get('/admin/blocks', (c) => c.json(allBlocks()))

  .post('/admin/blocks', validate('json', blockSchema), (c) => {
    const { value } = c.req.valid('json')
    if (isIP(value)) addBlock('ip', value)
    else addBlock('contact', normContact(value))

    return c.json(allBlocks(), 201)
  })

  .delete('/admin/blocks/:id', (c) => {
    db.prepare('DELETE FROM blocks WHERE id = ?').run(idParam(c))
    return c.json(allBlocks())
  })
