import { Check, ChevronDown, type LucideIcon } from 'lucide-react'
import { type KeyboardEvent, useEffect, useRef, useState } from 'react'

interface Props<Value extends string | number> {
  /** What is being chosen, for screen readers and as a tooltip. */
  label: string
  value: Value
  options: { value: Value; name: string; lang?: string }[]
  onPick: (value: Value) => void
  variant?: 'ghost' | 'secondary'
  icon?: LucideIcon
  /** Shows only the icon on phones. */
  compact?: boolean
}

/** A button that opens a short list to pick one thing from, in the site's own look. */
export function Dropdown<Value extends string | number>(props: Props<Value>) {
  const { label, value, options, onPick, variant = 'ghost', icon: Icon, compact } = props
  const current = options.find((option) => option.value === value)?.name ?? String(value)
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

  // Opening puts the keyboard on the current choice.
  useEffect(() => {
    if (open) root.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus()
  }, [open])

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
    <div className="dropdown" ref={root} onKeyDown={onKeyDown}>
      <button
        type="button"
        className={`btn ${variant} sm`}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${label}: ${current}`}
        title={label}
      >
        {Icon && <Icon />}
        <span className={compact ? 'hide-sm' : undefined}>{current}</span>
        <ChevronDown className="chevron" />
      </button>
      {open && (
        <div className="dropdown-menu" role="menu" aria-label={label}>
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="menuitemradio"
              aria-checked={option.value === value}
              lang={option.lang}
              onClick={() => {
                setOpen(false)
                root.current?.querySelector<HTMLElement>('button')?.focus()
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
