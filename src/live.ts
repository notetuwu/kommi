import { type QueryKey, type UseQueryOptions, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'

/** How often an open page asks whether anything changed. */
const EVERY_MS = 3000

/**
 * Keeps a page up to date without reloading it. Every few seconds it asks for the commission's pulse
 * (a short text that changes with every message, payment or status change) and has the page's data
 * loaded again when it differs from the last one seen. A hidden tab asks nothing, and catches up the
 * moment it is looked at again.
 */
export function useLive<Key extends QueryKey>(
  pulseQuery: UseQueryOptions<string, Error, string, Key>,
  dataKey: QueryKey,
  enabled: boolean,
) {
  const cache = useQueryClient()
  const { data: pulse } = useQuery({ ...pulseQuery, enabled, refetchInterval: EVERY_MS, retry: false })
  const last = useRef<string | undefined>(undefined)
  const latestKey = useRef(dataKey)

  latestKey.current = dataKey

  useEffect(() => {
    // The first answer is only the starting point: the page has just loaded the same state.
    if (last.current !== undefined && pulse !== undefined && pulse !== last.current) {
      void cache.invalidateQueries({ queryKey: latestKey.current })
    }

    if (pulse !== undefined) last.current = pulse
  }, [pulse, cache])
}
