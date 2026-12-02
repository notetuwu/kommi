import { useEffect, useRef } from 'react'

/** How often an open page asks whether anything changed. */
const EVERY_MS = 3000

/**
 * Keeps a page up to date without reloading it. Every few seconds, while the page is in view, it
 * asks for the commission's pulse (a short text that changes with every message, payment or status
 * change) and calls `onChange` when it differs from the last one seen. A hidden tab asks nothing,
 * and catches up the moment it is looked at again.
 */
export function useLive(getPulse: () => Promise<string>, onChange: () => void, enabled = true) {
  // The latest functions, so the timer below never has to be restarted for them.
  const latest = useRef({ getPulse, onChange })
  latest.current = { getPulse, onChange }

  useEffect(() => {
    if (!enabled) return
    let last: string | null = null
    let stopped = false
    let asking = false

    const check = async () => {
      if (stopped || asking || document.visibilityState !== 'visible') return
      asking = true
      try {
        const pulse = await latest.current.getPulse()
        if (stopped) return
        // The first answer is only the starting point: the page has just loaded the same state.
        if (last !== null && pulse !== last) latest.current.onChange()
        last = pulse
      } catch {
        // Offline for a moment, or asked too often: simply try again on the next turn.
      } finally {
        asking = false
      }
    }

    void check()
    const timer = window.setInterval(() => void check(), EVERY_MS)
    document.addEventListener('visibilitychange', check)
    return () => {
      stopped = true
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [enabled])
}
