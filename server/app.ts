import fs from 'node:fs'
import path from 'node:path'
import { serveStatic } from '@hono/node-server/serve-static'
import { type Context, Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { HTTPException } from 'hono/http-exception'
import { requireLogin } from './accounts/auth.routes'
import { adminRoutes, publicRoutes } from './api-type'
import { STATIC_DIR } from './core/config'
import { fail, HttpError } from './core/errors'
import { securityHeaders } from './core/headers'
import { type AdminEnv, siteUrl } from './core/http'
import { MAX_IMAGE_BYTES, MAX_IMAGES_PER_UPLOAD } from './files/images'
import { withPreview } from './site/embed'

export const app = new Hono()

app.use(securityHeaders)

const api = new Hono<AdminEnv>()

api.onError((err, c) => {
  if (err instanceof HttpError) return c.json({ ...err.extra, error: err.message }, err.status)

  // Raised by Hono itself, for a body that is not valid JSON for instance.
  if (err instanceof HTTPException) return c.json({ error: 'Invalid request.' }, err.status)

  console.error(err)

  return c.json({ error: 'Something went wrong.' }, 500)
})

api.notFound((c) => c.json({ error: 'Not found.' }, 404))

const posts = (c: Context, path: RegExp) => c.req.method === 'POST' && path.test(c.req.path)

// Only the image upload routes accept large multipart bodies; everything else is small JSON.
const UPLOAD_PATHS =
  /^\/api\/(public\/requests|public\/track\/[a-z0-9]+\/messages|admin\/works|admin\/background|admin\/icon|admin\/fonts|admin\/email-images|admin\/stream-images|admin\/question-image|admin\/link-icon|admin\/loyalty\/cards\/\d+\/(picture|stamp)|admin\/commissions\/\d+\/(attachments|updates))$/
const isUploadRoute = (c: Context) => posts(c, UPLOAD_PATHS)

// Finished files arrive as the raw request body and are streamed to disk with their own size limit.
const FILE_PATHS = /^\/api\/admin\/(commissions\/\d+\/(files|media)|showcase-media)$/
const isFileRoute = (c: Context) => posts(c, FILE_PATHS)

// All the email texts, or all the texts of a language, are saved at once.
const isEmailRoute = (c: Context) =>
  c.req.method === 'PUT' && (c.req.path === '/api/admin/emails' || c.req.path.startsWith('/api/admin/languages/'))

// A spreadsheet with hundreds of commissions.
const isImportRoute = (c: Context) => posts(c, /^\/api\/admin\/import$/)

const tooLarge = (c: Context) => c.json({ error: 'That upload is too large.' }, 413)
const limit = (maxSize: number) => bodyLimit({ maxSize, onError: tooLarge })

const smallBody = limit(64 * 1024)
const emailBody = limit(512 * 1024)
const importBody = limit(5 * 1024 * 1024)
const uploadBody = limit(MAX_IMAGES_PER_UPLOAD * MAX_IMAGE_BYTES + 1024 * 1024)

api.use((c, next) => {
  if (isFileRoute(c)) return next()
  if (isUploadRoute(c)) return uploadBody(c, next)
  if (isEmailRoute(c)) return emailBody(c, next)
  if (isImportRoute(c)) return importBody(c, next)

  return smallBody(c, next)
})

/** The kind of body a write to this route has to carry. */
function expectedType(c: Context): string {
  if (isFileRoute(c)) return 'application/octet-stream'
  if (isUploadRoute(c)) return 'multipart/form-data'

  return 'application/json'
}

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

    if (!sameOrigin) return fail(403, 'Cross-site request blocked.')
    const contentType = c.req.header('content-type')?.toLowerCase() ?? ''
    if (!contentType.startsWith(expectedType(c))) return fail(400, 'Invalid request.')
  }

  await next()
})

// Public routes first; everything mounted after `requireLogin` is private.
for (const routes of publicRoutes) api.route('/', routes)
api.use('/admin/*', requireLogin)
for (const routes of adminRoutes) api.route('/', routes as Hono<AdminEnv>)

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

  // Every page of the site is this one file, sent with the tags for link previews (see embed.ts).
  const template = fs.readFileSync(path.join(STATIC_DIR, 'index.html'), 'utf8')

  const page = (c: Context) =>
    c.html(withPreview(template, siteUrl(c)), 200, {
      'Cache-Control': 'no-cache',
    })

  app.get('/', page)
  app.get('/index.html', page)
  app.use(serveStatic({ root: STATIC_DIR }))
  // Any other path is a client-side route.
  app.get('*', page)
}
