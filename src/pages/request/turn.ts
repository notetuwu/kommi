import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { api } from '../../api'
import { showsOwnError } from '../../api/queries'

/**
 * The slot held for someone in the waitlist queue, from the link in their "your turn" email (?turn=...).
 * `held` is the type it is for (null: any type), `gone` says the link came too late.
 */
export function useHeldTurn() {
  const token = useSearchParams()[0].get('turn') ?? ''
  const turn = useQuery({
    queryKey: ['held-turn', token],
    queryFn: () => api.heldTurn(token),
    enabled: !!token,
    retry: false,
    // The page says so itself when the slot is no longer held.
    meta: showsOwnError,
    staleTime: Number.POSITIVE_INFINITY,
  })

  return {
    token: turn.data ? token : '',
    held: turn.data ? turn.data.typeId : undefined,
    until: turn.data?.until ?? null,
    loading: !!token && turn.isPending,
    gone: !!token && turn.isError,
  }
}
