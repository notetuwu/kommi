import { Hono } from 'hono'
import {
  deleteTabQuerySchema,
  galleryTabOrderSchema,
  galleryTabSchema,
  pieceTabSchema,
} from '../../shared/schemas/showcase'
import { type AdminEnv, idParam } from '../core/http'
import { validate } from '../core/validate'
import { addTab, deleteTab, orderTabs, renameTab, setPieceTab } from './gallery-tabs'
import { showcase } from './showcase'

/** The tabs of the gallery page, and which piece is in which. Each answers with the whole portfolio. */
export const galleryTabApi = new Hono<AdminEnv>()
  .post('/admin/gallery-tabs', validate('json', galleryTabSchema), (c) => {
    addTab(c.req.valid('json').name)

    return c.json(showcase(), 201)
  })

  .patch('/admin/gallery-tabs/:id', validate('json', galleryTabSchema), (c) => {
    renameTab(idParam(c), c.req.valid('json').name)

    return c.json(showcase())
  })

  /** With `?pieces=delete` everything in the tab is deleted with it; otherwise its pieces move to the front page. */
  .delete('/admin/gallery-tabs/:id', validate('query', deleteTabQuerySchema), (c) => {
    deleteTab(idParam(c), c.req.valid('query').pieces === 'delete')

    return c.json(showcase())
  })

  .put('/admin/gallery-tabs/order', validate('json', galleryTabOrderSchema), (c) => {
    orderTabs(c.req.valid('json').order)

    return c.json(showcase())
  })

  /** Puts a piece ("w12" or "m3") into a tab of the gallery, or with `tab: null` onto the front page. */
  .put('/admin/showcase/tab', validate('json', pieceTabSchema), (c) => {
    const { key, tab } = c.req.valid('json')
    setPieceTab(key, tab)

    return c.json(showcase())
  })
