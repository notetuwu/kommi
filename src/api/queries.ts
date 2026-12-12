import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { api } from './index'

/** For pages that show a loading problem themselves; all others get a toast (see query.ts). */
export const showsOwnError = { showsOwnError: true }
/** Loaded once and never again by itself. */
const once = { staleTime: Number.POSITIVE_INFINITY, refetchOnWindowFocus: false, retry: false }

/**
 * Everything the front end loads from the server. This is the only way to load something:
 *
 *   const { data } = useQuery(queries.types())
 *
 * After a change, put the server's answer in its place, or have it loaded again:
 *
 *   cache.setQueryData(queries.types().queryKey, answer)
 *   cache.invalidateQueries(queries.types())
 *
 * What only a logged-in account may see has a key starting with 'admin', and is dropped on logging out.
 */
export const queries = {
  // ---- Everyone
  site: () => queryOptions({ queryKey: ['site'], queryFn: api.site, meta: showsOwnError }),
  /** The gallery page's tabs and pieces, which the home page is not sent. */
  gallery: () => queryOptions({ queryKey: ['gallery'], queryFn: api.gallery, meta: showsOwnError }),
  /** The site's 7TV emotes by name. They rarely change, and a page without them is still complete. */
  emotes: () => queryOptions({ queryKey: ['emotes'], queryFn: api.emotes, meta: showsOwnError, staleTime: 5 * 60_000 }),
  track: (code: string) =>
    queryOptions({ queryKey: ['track', code], queryFn: () => api.track(code), meta: showsOwnError }),
  trackPulse: (code: string) =>
    queryOptions({ queryKey: ['track-pulse', code], queryFn: () => api.trackPulse(code), meta: showsOwnError }),
  stream: (token: string) =>
    queryOptions({ queryKey: ['stream', token], queryFn: () => api.stream(token), meta: showsOwnError }),
  rights: (code: string) =>
    queryOptions({ queryKey: ['rights', code], queryFn: () => api.rights(code), meta: showsOwnError, retry: false }),
  clientPage: (token: string) =>
    queryOptions({ queryKey: ['client', token], queryFn: () => api.clientPage(token), meta: showsOwnError }),
  invite: (token: string) =>
    queryOptions({ queryKey: ['invite', token], queryFn: () => api.invite(token), meta: showsOwnError, ...once }),
  /** Opening the link confirms the request; opening it again leads to the same commission. */
  confirmRequest: (token: string) =>
    queryOptions({
      queryKey: ['confirm', token],
      queryFn: () => api.confirmRequest(token),
      meta: showsOwnError,
      ...once,
    }),

  // ---- Logged-in accounts
  me: () => queryOptions({ queryKey: ['admin', 'me'], queryFn: api.me, meta: showsOwnError }),
  accounts: () => queryOptions({ queryKey: ['admin', 'accounts'], queryFn: api.accounts }),
  connections: () => queryOptions({ queryKey: ['admin', 'connections'], queryFn: api.connections }),
  overview: () => queryOptions({ queryKey: ['admin', 'overview'], queryFn: api.overview }),
  commission: (id: number) =>
    queryOptions({ queryKey: ['admin', 'commission', id], queryFn: () => api.commission(id) }),
  commissionPulse: (id: number) =>
    queryOptions({
      queryKey: ['admin', 'commission-pulse', id],
      queryFn: () => api.commissionPulse(id),
      meta: showsOwnError,
    }),
  /** The extras that can be added to a commission. */
  fittingExtras: (id: number) =>
    queryOptions({ queryKey: ['admin', 'commission-extras', id], queryFn: () => api.fittingExtras(id) }),
  income: (year?: number) =>
    queryOptions({
      queryKey: ['admin', 'income', year ?? 'current'],
      queryFn: () => api.income(year),
      // The old year stays on screen until the new one is there.
      placeholderData: keepPreviousData,
    }),
  receiptNote: () => queryOptions({ queryKey: ['admin', 'receipt-note'], queryFn: api.receiptNote }),
  streamAdmin: () => queryOptions({ queryKey: ['admin', 'stream'], queryFn: api.streamAdmin }),
  languages: () => queryOptions({ queryKey: ['admin', 'languages'], queryFn: api.languages }),
  emoteSets: () => queryOptions({ queryKey: ['admin', 'emotes'], queryFn: api.emoteSets }),
  themes: () => queryOptions({ queryKey: ['admin', 'themes'], queryFn: api.themes }),
  licences: () => queryOptions({ queryKey: ['admin', 'licences'], queryFn: api.licences }),
  loyalty: () => queryOptions({ queryKey: ['admin', 'loyalty'], queryFn: api.loyalty }),
  /**
   * The client's loyalty card on one commission. `version` is when the commission last changed: a new
   * status or price can change the card, so it is loaded again then.
   */
  commissionLoyalty: (id: number, version: string) =>
    queryOptions({
      queryKey: ['admin', 'commission-loyalty', id, version],
      queryFn: () => api.commissionLoyalty(id),
      placeholderData: keepPreviousData,
    }),
  changelog: () => queryOptions({ queryKey: ['admin', 'changelog'], queryFn: api.changelog, staleTime: 60 * 60_000 }),
  calendar: () => queryOptions({ queryKey: ['admin', 'calendar'], queryFn: api.calendar }),
  types: () => queryOptions({ queryKey: ['admin', 'types'], queryFn: api.types }),
  addons: () => queryOptions({ queryKey: ['admin', 'addons'], queryFn: api.addons }),
  waitlist: () => queryOptions({ queryKey: ['admin', 'waitlist'], queryFn: api.waitlist }),
  showcase: () => queryOptions({ queryKey: ['admin', 'showcase'], queryFn: api.showcase }),
  emails: () => queryOptions({ queryKey: ['admin', 'emails'], queryFn: api.emails }),
  blocks: () => queryOptions({ queryKey: ['admin', 'blocks'], queryFn: api.blocks }),
  /** A fresh secret for two-step login. Each call makes a new one, so it is asked for once per opening. */
  twoFactorSetup: () =>
    queryOptions({
      queryKey: ['admin', '2fa-setup'],
      queryFn: async () => {
        const { secret, uri } = await api.twoFactorSetup()
        const { toDataURL } = await import('qrcode')

        return { secret, qr: await toDataURL(uri, { margin: 1, width: 220 }) }
      },
      meta: showsOwnError,
      gcTime: 0,
      ...once,
    }),
}
