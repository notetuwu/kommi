import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { Button } from './controls'

const currentTheme = (): 'light' | 'dark' =>
  document.documentElement.dataset.theme === 'dark' ||
  (document.documentElement.dataset.theme !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    ? 'dark'
    : 'light'

/** Switches between light and dark and remembers the choice on this device. */
export function ThemeToggle() {
  const [theme, setTheme] = useState(currentTheme)
  const next = theme === 'dark' ? 'light' : 'dark'
  // The artist chose one look for everyone: there is nothing to switch.
  const fixed = document.documentElement.dataset.look && document.documentElement.dataset.look !== 'auto'
  const flip = () => {
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem('theme', next)
    } catch {
      // Private browsing may refuse storage; the switch still works for this visit.
    }
    setTheme(next)
  }
  if (fixed) return null
  return (
    <Button variant="ghost" size="icon" onClick={flip} aria-label={`Switch to ${next} theme`} title={`Switch to ${next} theme`}>
      {theme === 'dark' ? <Sun /> : <Moon />}
    </Button>
  )
}
