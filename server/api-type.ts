import type { Hono } from 'hono'
import { accountApi } from './routes/accounts'
import { approvalPublicApi, pinApi } from './routes/approval'
import { authApi, authPublicApi } from './routes/auth'
import { awayApi } from './routes/away'
import { badgeApi } from './routes/badge'
import { blockApi } from './routes/blocks'
import { calendarApi, calendarPublicApi } from './routes/calendar'
import { changelogApi } from './routes/changelog'
import { commissionApi } from './routes/commissions'
import { confirmApi } from './routes/confirm'
import { connectionApi } from './routes/connections'
import { emailApi, emailImageApi } from './routes/emails'
import { emoteApi, emotePublicApi } from './routes/emotes'
import { extraApi, extraPublicApi } from './routes/extras'
import { importApi } from './routes/import'
import { incomeApi } from './routes/income'
import { languageApi, languagePublicApi } from './routes/languages'
import { licenceApi, licencePublicApi } from './routes/licences'
import { backdropApi, lookApi } from './routes/look'
import { paypalApi } from './routes/paypal'
import { progressApi } from './routes/progress'
import { requestApi } from './routes/requests'
import { settingsApi } from './routes/settings'
import { setupApi } from './routes/setup'
import { shippingApi } from './routes/shipping'
import { showcaseApi } from './routes/showcase'
import { siteApi } from './routes/site'
import { streamApi, streamPublicApi } from './routes/stream'
import { stripeApi } from './routes/stripe'
import { trackApi } from './routes/track'
import { uploadApi } from './routes/uploads'
import { waitlistAdminApi, waitlistPublicApi } from './routes/waitlist'

/** Open to everyone. */
export const publicRoutes = [
  siteApi,
  backdropApi,
  badgeApi,
  calendarPublicApi,
  emailImageApi,
  emotePublicApi,
  languagePublicApi,
  setupApi,
  requestApi,
  confirmApi,
  trackApi,
  approvalPublicApi,
  licencePublicApi,
  streamPublicApi,
  extraPublicApi,
  paypalApi,
  stripeApi,
  waitlistPublicApi,
  authPublicApi,
] as const

/** Only for a logged-in account. */
export const adminRoutes = [
  authApi,
  accountApi,
  commissionApi,
  blockApi,
  emailApi,
  emoteApi,
  languageApi,
  uploadApi,
  progressApi,
  pinApi,
  extraApi,
  settingsApi,
  connectionApi,
  lookApi,
  showcaseApi,
  waitlistAdminApi,
  incomeApi,
  calendarApi,
  changelogApi,
  licenceApi,
  awayApi,
  importApi,
  streamApi,
  shippingApi,
] as const

// biome-ignore lint/suspicious/noExplicitAny: only the routes are read out of each group; its other two parts do not matter here
type RoutesOf<App> = App extends Hono<any, infer Routes, any> ? Routes : never
type Merge<Union> = (Union extends unknown ? (routes: Union) => void : never) extends (routes: infer All) => void
  ? All
  : never
type AllRoutes = Merge<RoutesOf<(typeof publicRoutes)[number] | (typeof adminRoutes)[number]>>

/**
 * Every route of the API as one type. The front end and the tests build their client from it, so a
 * route's address, input and answer are checked by the compiler. A new group of routes only has to
 * be added to one of the two lists above.
 */
export type AppType = Hono<object, AllRoutes, '/'>
