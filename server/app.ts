import { serveStatic } from '@hono/node-server/serve-static'
import fs from 'node:fs'
import { Hono, type Context } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { STATIC_DIR } from './config'
import { fail, HttpError } from './errors'
import { securityHeaders } from './headers'
import type { Api } from './http'
import { MAX_IMAGE_BYTES, MAX_IMAGES_PER_UPLOAD } from './images'
import { accountRoutes } from './routes/accounts'
import { authRoutes } from './routes/auth'
import { badgeRoute } from './routes/badge'
import { blockRoutes } from './routes/blocks'
import { incomeRoutes } from './routes/income'
import { waitlistPublicRoutes, waitlistRoutes } from './routes/waitlist'
import { commissionRoutes } from './routes/commissions'
import { connectionRoutes } from './routes/connections'
import { emailRoutes } from './routes/emails'
import { backdropRoute, lookRoutes } from './routes/look'
import { paypalRoutes } from './routes/paypal'
import { progressRoutes } from './routes/progress'
import { requestRoutes } from './routes/requests'
import { settingsRoutes } from './routes/settings'
import { setupRoutes } from './routes/setup'
import { showcaseRoutes } from './routes/showcase'
import { siteRoutes } from './routes/site'
import { trackRoutes } from './routes/track'
import { uploadRoutes } from './routes/uploads'

export const app = new Hono()

app.use(securityHeaders)

const api: Api = new Hono()

api.onError((err, c) => {
  if (err instanceof HttpError) return c.json({ error: err.message }, err.status)
  console.error(err)
  return c.json({ error: 'Something went wrong.' }, 500)
})
api.notFound((c) => c.json({ error: 'Not found.' }, 404))

// Only the image upload routes accept large multipart bodies; everything else is small JSON.
const isUploadRoute = (c: Context) =>
  c.req.method === 'POST' && /^\/api\/(public\/requests|public\/track\/[a-z0-9]+\/messages|admin\/works|admin\/background|admin\/icon|admin\/commissions\/\d+\/(attachments|updates))$/.test(c.req.path)
// Finished files arrive as the raw request body and are streamed to disk with their own size limit.
const isFileRoute = (c: Context) => c.req.method === 'POST' && /^\/api\/admin\/commissions\/\d+\/files$/.test(c.req.path)
const tooLarge = (c: Context) => c.json({ error: 'That upload is too large.' }, 413)
const smallBody = bodyLimit({ maxSize: 64 * 1024, onError: tooLarge })
const uploadBody = bodyLimit({ maxSize: MAX_IMAGES_PER_UPLOAD * MAX_IMAGE_BYTES + 1024 * 1024, onError: tooLarge })
api.use((c, next) => (isFileRoute(c) ? next() : isUploadRoute(c) ? uploadBody(c, next) : smallBody(c, next)))

api.use(async (c, next) => {
  c.header('Cache-Control', 'no-store')
  c.header('X-Robots-Tag', 'noindex')
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) {
    // CSRF defence on top of the SameSite=Strict cookie: writes must be same-origin JSON.
    const origin = c.req.header('origin')
    const host = c.req.header('host')
    let sameOrigin = false
    try {
      sameOrigin = !!origin && !!host && new URL(origin).host === host
    } catch {
      sameOrigin = false
    }
    if (!sameOrigin) fail(403, 'Cross-site request blocked.')
    const contentType = c.req.header('content-type')?.toLowerCase() ?? ''
    const expected = isFileRoute(c) ? 'application/octet-stream' : isUploadRoute(c) ? 'multipart/form-data' : 'application/json'
    if (!contentType.startsWith(expected)) fail(400, 'Invalid request.')
  }
  await next()
})

// Public routes first. authRoutes adds the login check, so everything registered after it is private.
for (const routes of [siteRoutes, backdropRoute, badgeRoute, setupRoutes, requestRoutes, trackRoutes, paypalRoutes, waitlistPublicRoutes]) routes(api)
authRoutes(api)
for (const routes of [accountRoutes, commissionRoutes, blockRoutes, emailRoutes, uploadRoutes, progressRoutes, settingsRoutes, connectionRoutes, lookRoutes, showcaseRoutes, waitlistRoutes, incomeRoutes]) routes(api)

app.route('/api', api)

// The built front end (production; in development Vite serves it).
if (fs.existsSync(STATIC_DIR)) {
  app.use(
    '/assets/*',
    serveStatic({
      root: STATIC_DIR,
      onFound: (_path, c) => c.header('Cache-Control', 'public, max-age=31536000, immutable'),
    }),
  )
  app.use(serveStatic({ root: STATIC_DIR }))
  // Any other path is a client-side route.
  app.get('*', serveStatic({ root: STATIC_DIR, path: 'index.html' }))
}
