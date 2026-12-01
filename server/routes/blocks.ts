import { isIP } from 'node:net'
import { normContact } from '../clients'
import { db } from '../db'
import { fail } from '../errors'
import { body, idParam, text, type Api } from '../http'
import { addBlock, allBlocks } from '../spam'

/** The list of blocked senders. */
export function blockRoutes(api: Api) {
  api.get('/admin/blocks', (c) => c.json(allBlocks()))

  api.post('/admin/blocks', async (c) => {
    const value = text((await body(c)).value, 160)
    if (!value) fail(400, 'Enter an email address, a contact or a network address.')
    if (isIP(value)) addBlock('ip', value)
    else addBlock('contact', normContact(value))
    return c.json(allBlocks(), 201)
  })

  api.delete('/admin/blocks/:id', (c) => {
    db.prepare('DELETE FROM blocks WHERE id = ?').run(idParam(c))
    return c.json(allBlocks())
  })
}
