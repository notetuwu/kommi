import { Moon, Sun } from 'lucide-react'
import { useEffect, useReducer } from 'react'
import type { Mode } from '../../shared/types'
import { chooseTheme, currentTheme, THEME_EVENT } from '../look/look'
import { Button } from './controls'

/** The mode the page is drawn in, kept up to date when it changes. */
export function useTheme(): Mode {
  const [, redraw] = useReducer((n: number) => n + 1, 0)
  useEffect(() => {
    const device = window.matchMedia('(prefers-color-scheme: dark)')
    window.addEventListener(THEME_EVENT, redraw)
    device.addEventListener('change', redraw)

    return () => {
      window.removeEventListener(THEME_EVENT, redraw)
      device.removeEventListener('change', redraw)
    }
  }, [])

  return currentTheme()
}

/** Switches between light and dark and remembers the choice on this device. */
export function ThemeToggle() {
  const theme = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  // The artist chose one look for everyone: there is nothing to switch.
  const fixed = document.documentElement.dataset.look && document.documentElement.dataset.look !== 'auto'
  if (fixed) return null

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => chooseTheme(next)}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
    >
      {theme === 'dark' ? <Sun /> : <Moon />}
    </Button>
  )
}
