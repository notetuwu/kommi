import { Check, ChevronDown, Languages } from 'lucide-react'
import { type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { LANGUAGES, language, setLanguage, t } from '../i18n'

/** Lets a visitor read the site in another language. Hidden while there is only one. */
export function LanguagePicker() {
  const codes = Object.keys(LANGUAGES)
  const current = language()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  // A click anywhere else closes the list.
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  // Opening puts the keyboard on the language in use.
  useEffect(() => {
    if (open) root.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus()
  }, [open])

  if (codes.length < 2) return null

  const onKeyDown = (e: KeyboardEvent) => {
    if (!open) return
    if (e.key === 'Escape') {
      setOpen(false)
      root.current?.querySelector<HTMLElement>('button')?.focus()
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const items = [...(root.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])]
      const at = items.indexOf(document.activeElement as HTMLElement)
      items[(at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
    }
  }

  return (
    <div className="language-picker" ref={root} onKeyDown={onKeyDown}>
      <button
        type="button"
        className="btn ghost sm"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        title={t('common.nav.language')}
      >
        <Languages />
        <span className="hide-sm">{LANGUAGES[current] ?? current}</span>
        <ChevronDown className="chevron" />
      </button>
      {open && (
        <div className="language-menu" role="menu" aria-label={t('common.nav.language')}>
          {codes.map((code) => (
            <button
              key={code}
              type="button"
              role="menuitemradio"
              aria-checked={code === current}
              lang={code}
              onClick={() => {
                setOpen(false)
                if (code !== current) setLanguage(code)
              }}
            >
              {LANGUAGES[code]}
              {code === current && <Check />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
