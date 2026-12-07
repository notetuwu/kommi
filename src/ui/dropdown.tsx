import { Check, ChevronDown, type LucideIcon } from 'lucide-react'
import { type KeyboardEvent, useLayoutEffect, useRef, useState } from 'react'

interface Props<Value extends string | number> {
  /** What is being chosen, for screen readers and as a tooltip. */
  label: string
  value: Value
  options: { value: Value; name: string; lang?: string }[]
  onPick: (value: Value) => void
  /** 'field' looks like the other boxes of a form. */
  variant?: 'ghost' | 'secondary' | 'field'
  icon?: LucideIcon
  /** Shows only the icon on phones. */
  compact?: boolean
}

/** Puts the list under its button, or above it when there is more room there, and never outside the window. */
function place(list: HTMLElement, anchor: DOMRect) {
  const gap = 6
  const below = window.innerHeight - anchor.bottom
  const above = anchor.top
  const upwards = below < list.offsetHeight + 2 * gap && above > below

  list.style.minWidth = `${Math.max(anchor.width, 64)}px`
  list.style.maxHeight = `${Math.min(280, (upwards ? above : below) - 2 * gap)}px`
  list.style.left = `${Math.max(gap, Math.min(anchor.left, window.innerWidth - list.offsetWidth - gap))}px`
  list.style.top = `${upwards ? anchor.top - gap - list.offsetHeight : anchor.bottom + gap}px`
}

/** A button that opens a short list to pick one thing from, in the site's own look. */
export function Dropdown<Value extends string | number>(props: Props<Value>) {
  const { label, value, options, onPick, variant = 'ghost', icon: Icon, compact } = props
  const field = variant === 'field'
  const current = options.find((option) => option.value === value)?.name ?? String(value)
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const button = () => root.current?.querySelector<HTMLElement>('button')
  const items = () => [...(menu.current?.querySelectorAll<HTMLElement>('button') ?? [])]

  // The list lies above everything else on the page, so no window or panel can cut it off.
  useLayoutEffect(() => {
    const list = menu.current
    const anchor = root.current
    if (!open || !list || !anchor) return
    list.showPopover()
    const follow = () => place(list, anchor.getBoundingClientRect())

    follow()
    const chosen = list.querySelector<HTMLElement>('[aria-checked="true"]') ?? list.querySelector('button')

    chosen?.focus()

    const close = () => setOpen(false)
    // A click on the field's own label is left to the button.
    const onPointer = (e: PointerEvent) => {
      if (!(anchor.closest('label') ?? anchor).contains(e.target as Node)) close()
    }
    const onScroll = (e: Event) => {
      if (e.target !== list) follow()
    }

    document.addEventListener('pointerdown', onPointer)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', follow)

    return () => {
      document.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', follow)
    }
  }, [open])

  const onKeyDown = (e: KeyboardEvent) => {
    if (!open) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      e.preventDefault()
      setOpen(true)
    } else if (e.key === 'Escape') {
      // Only the list closes, not the window it is in.
      e.preventDefault()
      setOpen(false)
      button()?.focus()
    } else if (e.key === 'Tab') {
      button()?.focus()
      setOpen(false)
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const list = items()
      const at = list.indexOf(document.activeElement as HTMLElement)
      list[(at + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus()
    } else if (e.key.length === 1 && e.key !== ' ') {
      const letter = e.key.toLowerCase()
      const match = items().find((item) => item.textContent?.toLowerCase().startsWith(letter))
      match?.focus()
    }
  }

  return (
    <div className={`dropdown ${field ? 'wide' : ''}`} ref={root}>
      <button
        type="button"
        className={field ? 'input dropdown-field' : `btn ${variant} sm`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onKeyDown}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${label}: ${current}`}
        title={field ? undefined : label}
      >
        {Icon && <Icon />}
        <span className={compact ? 'hide-sm' : undefined}>{current}</span>
        <ChevronDown className="chevron" />
      </button>
      {open && (
        <div
          ref={menu}
          popover="manual"
          className="dropdown-menu"
          role="menu"
          tabIndex={-1}
          aria-label={label}
          // Inside a field's label, a click next to the choices would otherwise press the button again.
          onClick={(e) => e.preventDefault()}
          onKeyDown={onKeyDown}
        >
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="menuitemradio"
              aria-checked={option.value === value}
              lang={option.lang}
              onClick={() => {
                setOpen(false)
                button()?.focus()
                if (option.value !== value) onPick(option.value)
              }}
            >
              {option.name}
              {option.value === value && <Check />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
