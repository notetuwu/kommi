import type { Hono } from 'hono'
import { accountApi } from './accounts/accounts.routes'
import { authApi, authPublicApi } from './accounts/auth.routes'
import { setupApi } from './accounts/setup.routes'
import { commissionClientApi } from './commissions/clients.routes'
import { commissionApi } from './commissions/commissions.routes'
import { importApi } from './commissions/import.routes'
import { progressApi } from './commissions/progress.routes'
import { shippingApi } from './commissions/shipping.routes'
import { uploadApi } from './commissions/uploads.routes'
import { emoteApi, emotePublicApi } from './look/emotes.routes'
import { fontApi, fontPublicApi } from './look/fonts.routes'
import { galleryPublicApi } from './look/gallery.routes'
import { galleryTabApi } from './look/gallery-tabs.routes'
import { linkIconApi, linkIconPublicApi } from './look/link-icons.routes'
import { backdropApi, lookApi } from './look/look.routes'
import { showcaseApi } from './look/showcase.routes'
import { commissionLoyaltyApi } from './loyalty/commission-loyalty.routes'
import { loyaltyApi, loyaltyPublicApi } from './loyalty/loyalty.routes'
import { emailApi, emailImageApi } from './mail/emails.routes'
import { incomeApi } from './payments/income.routes'
import { paypalApi } from './payments/paypal.routes'
import { stripeApi } from './payments/stripe.routes'
import { awayApi } from './requests/away.routes'
import { badgeApi } from './requests/badge.routes'
import { blockApi } from './requests/blocks.routes'
import { confirmApi } from './requests/confirm.routes'
import { requestApi } from './requests/requests.routes'
import { waitlistAdminApi, waitlistPublicApi } from './requests/waitlist.routes'
import { calendarApi, calendarPublicApi } from './site/calendar.routes'
import { changelogApi } from './site/changelog.routes'
import { connectionApi } from './site/connections.routes'
import { languageApi, languagePublicApi } from './site/languages.routes'
import { settingsApi } from './site/settings.routes'
import { siteApi } from './site/site.routes'
import { streamApi, streamPublicApi } from './stream/stream.routes'
import { approvalPublicApi, pinApi } from './tracking/approval.routes'
import { extraApi, extraPublicApi } from './tracking/extras.routes'
import { findApi } from './tracking/find.routes'
import { licenceApi, licencePublicApi } from './tracking/licences.routes'
import { trackApi } from './tracking/track.routes'

/** Open to everyone. */
export const publicRoutes = [
  siteApi,
  galleryPublicApi,
  findApi,
  backdropApi,
  linkIconPublicApi,
  fontPublicApi,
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
  loyaltyPublicApi,
] as const

/** Only for a logged-in account. */
export const adminRoutes = [
  authApi,
  accountApi,
  commissionApi,
  commissionClientApi,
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
  linkIconApi,
  fontApi,
  showcaseApi,
  galleryTabApi,
  waitlistAdminApi,
  incomeApi,
  calendarApi,
  changelogApi,
  licenceApi,
  awayApi,
  importApi,
  streamApi,
  shippingApi,
  loyaltyApi,
  commissionLoyaltyApi,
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
