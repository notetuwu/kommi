import { QueryCache, QueryClient } from '@tanstack/react-query'
import { showToast } from '../ui/toast'
import { ApiError } from './http'

/**
 * Holds what was loaded from the server, so pages share it and it is refreshed in one place.
 * What can be loaded is listed in queries.ts; changes go through `useSave` in save.ts.
 */
export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    // Nothing to show at all: say why. A failed refresh stays quiet, as the page still shows what it had.
    onError: (error, query) => {
      if (query.state.data === undefined && !query.meta?.showsOwnError) showToast(error.message, 'error')
    },
  }),
  defaultOptions: {
    queries: {
      // Always asks again when a page opens; what is already known shows meanwhile.
      staleTime: 0,
      // An answer like "not found" or "not allowed" will not change by asking again; a lost connection might.
      retry: (failures, error) => failures < 2 && !(error instanceof ApiError && error.status > 0),
    },
  },
})

/** Drops everything only a logged-in account may see, so the next person never finds it here. */
export const forgetAccount = () => queryClient.removeQueries({ queryKey: ['admin'] })
