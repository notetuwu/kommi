import { accountApi } from './account'
import { commissionApi } from './commissions'
import { publicApi } from './public'
import { siteApi } from './site'

export * from './files'
export { ApiError } from './http'

/**
 * Every call the front end makes to the server, by name. Each one is a line in one of the four files
 * next to this one, built on the typed client in client.ts: what a call takes and what it answers
 * comes from the server's own route, so there are no types to keep in step by hand.
 */
export const api = { ...publicApi, ...accountApi, ...commissionApi, ...siteApi }
