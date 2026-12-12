import { Hono } from 'hono'
import type { PublicGallery } from '../../shared/types'
import { usedGalleryTabs } from './gallery-tabs'
import { allShowcaseMedia, allWorks } from './showcase'

/**
 * The gallery page: the tabs that have something in them, and their pieces. The home page is not sent
 * these, as there may be very many; its pictures and recordings are served by the routes of the site.
 */
export const galleryPublicApi = new Hono().get('/public/gallery', (c) => {
  const gallery: PublicGallery = {
    tabs: usedGalleryTabs(),
    works: allWorks('gallery'),
    media: allShowcaseMedia('gallery'),
  }

  return c.json(gallery)
})
