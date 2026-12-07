import { useSyncExternalStore } from 'react'
import { ACTIVE, type Commission } from '../../../../shared/types'

export type View = 'board' | 'list'
export type Filter = 'active' | 'requests' | 'completed' | 'archived' | 'all'

export const FILTERS: { key: Filter; label: string; match: (c: Commission) => boolean }[] = [
  { key: 'active', label: 'Active', match: (c) => ACTIVE.includes(c.status) },
  { key: 'requests', label: 'Requests', match: (c) => c.status === 'requested' },
  { key: 'completed', label: 'Completed', match: (c) => c.status === 'completed' },
  { key: 'archived', label: 'Declined / cancelled', match: (c) => c.status === 'declined' || c.status === 'cancelled' },
  { key: 'all', label: 'All', match: () => true },
]

export function initialView(): View {
  const saved = localStorage.getItem('commission-view')
  if (saved === 'board' || saved === 'list') return saved

  return window.matchMedia('(min-width: 900px)').matches ? 'board' : 'list'
}

/** The board's columns need room side by side. A phone has none, so it shows the list only. */
const ROOM_FOR_BOARD = '(min-width: 700px)'

export function useRoomForBoard(): boolean {
  return useSyncExternalStore(
    (changed) => {
      const screen = window.matchMedia(ROOM_FOR_BOARD)

      screen.addEventListener('change', changed)
      return () => screen.removeEventListener('change', changed)
    },
    () => window.matchMedia(ROOM_FOR_BOARD).matches,
  )
}

/** Ticks or unticks commissions for the bulk actions. */
export type Select = (ids: number[], on: boolean) => void
