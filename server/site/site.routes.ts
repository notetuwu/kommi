import { readFile } from 'node:fs/promises'
import { Hono } from 'hono'
import { pictureQuerySchema } from '../../shared/schemas/common'
import { ACTIVE, type PublicReview, type QueueItem, type SiteData } from '../../shared/types'
import { needsSetup } from '../accounts/users'
import { processFor } from '../commissions/processes'
import { db } from '../core/db'
import { fail } from '../core/errors'
import { idParam, type Row } from '../core/http'
import { validate } from '../core/validate'
import { imagePath } from '../files/images'
import { mediaResponse } from '../files/media'
import { usedGalleryTabs } from '../look/gallery-tabs'
import { allShowcaseMedia, allWorks } from '../look/showcase'
import { mailEnabled } from '../mail/mail'
import { paypalClientId } from '../payments/paypal'
import { stripeOn } from '../payments/stripe'
import { awayNow, takesRequests } from '../requests/away'
import { captchaSiteKey } from '../requests/captcha'
import { guardOn } from '../requests/guard'
import { activeAddons, availability } from '../requests/slots'
import { newStamp } from '../requests/suspicion'
import { allLicences } from '../tracking/licences'
import { languageNames } from './languages'
import { getSettings } from './settings'

/** The public pages: everything the home page shows, and the pieces of the portfolio. */
export const siteApi = new Hono()
  .get('/public/site', (c) => {
    const settings = getSettings()
    const { types, slotsLeft, full } = availability(settings)
    let queue: QueueItem[] = []
    if (settings.showQueue) {
      const placeholders = ACTIVE.map(() => '?').join(',')
      queue = db
        .prepare(`SELECT client_name, type_name, status FROM commissions WHERE status IN (${placeholders}) ORDER BY id`)
        .all(...ACTIVE)
        .map((r) => {
          const row = r as Row
          // Only an initial is public, never the client's full name.
          const initial = [...String(row.client_name).trim()][0]?.toUpperCase() ?? '?'

          return {
            label: `${initial}.`,
            typeName: row.type_name,
            process: processFor(row.type_name, settings).id,
            status: row.status,
          }
        })
    }

    const reviews: PublicReview[] = db
      .prepare('SELECT id, author, body, rating FROM reviews WHERE approved = 1 ORDER BY id DESC LIMIT 12')
      .all()
      .map((r) => r as PublicReview)

    return c.json({
      needsSetup: needsSetup(),
      settings,
      types,
      queue,
      works: allWorks('front'),
      media: allShowcaseMedia('front'),
      gallery: usedGalleryTabs().length > 0,
      reviews,
      addons: activeAddons(),
      licences: allLicences().filter((licence) => licence.offered),
      taking: takesRequests(settings),
      away: awayNow(),
      full,
      slotsLeft,
      waitlist: mailEnabled(),
      paypalClientId: paypalClientId(),
      stripe: stripeOn(),
      confirmEmail: mailEnabled() && (settings.confirmRequests || guardOn(settings)),
      formStamp: newStamp(),
      turnstileSiteKey: captchaSiteKey(),
      languages: languageNames(),
    } satisfies SiteData)
  })

  /** A sound or video piece of the gallery, played in the page. */
  .get('/public/showcase-media/:id', (c) => {
    const row = db.prepare('SELECT * FROM showcase_media WHERE id = ?').get(idParam(c)) as Row | undefined
    if (!row) return fail(404, 'Not found.')

    return mediaResponse(row.file_key, row.mime, row.size, c.req.header('range'))
  })

  /** Gallery images are public and never change once stored, so browsers may cache them for good. */
  .get('/public/works/:id/image', validate('query', pictureQuerySchema), async (c) => {
    const row = db.prepare('SELECT file_key FROM works WHERE id = ?').get(idParam(c)) as Row | undefined
    if (!row) return fail(404, 'Not found.')
    const data = await readFile(imagePath('works', row.file_key, c.req.query('size') === 'thumb' ? 'thumb' : 'full'))

    return c.body(data, 200, { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable' })
  })
