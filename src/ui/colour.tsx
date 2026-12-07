import { Pipette } from 'lucide-react'
import { type KeyboardEvent, type PointerEvent, type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { ColourPanel } from './colour-panel'

interface Props {
  /** What the colour is for, for screen readers and as a tooltip. */
  label: string
  value: string
  onChange: (value: string) => void
  /** In place of the small square of colour. */
  children?: ReactNode
  className?: string
}

/** Below its button, or above it when there is more room there, and never outside the window. */
function place(panel: HTMLElement, anchor: DOMRect) {
  const gap = 8
  const below = window.innerHeight - anchor.bottom
  const upwards = below < panel.offsetHeight + gap && anchor.top > below
  const top = upwards ? anchor.top - gap - panel.offsetHeight : anchor.bottom + gap

  panel.style.top = `${Math.max(gap, Math.min(top, window.innerHeight - panel.offsetHeight - gap))}px`
  panel.style.left = `${Math.max(gap, Math.min(anchor.left, window.innerWidth - panel.offsetWidth - gap))}px`
}

/** A button that shows a colour and opens the site's own picker for it. */
export function ColourPicker({ label, value, onChange, children, className = 'colour-button' }: Props) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)

  // Like a dropdown list, it lies above everything else on the page.
  useLayoutEffect(() => {
    const box = panel.current
    const anchor = button.current
    if (!open || !box || !anchor) return
    box.showPopover()
    const follow = () => place(box, anchor.getBoundingClientRect())

    follow()
    const onPointer = (e: globalThis.PointerEvent) => {
      const at = e.target as Node
      if (!box.contains(at) && !anchor.contains(at)) setOpen(false)
    }

    document.addEventListener('pointerdown', onPointer)
    window.addEventListener('scroll', follow, true)
    window.addEventListener('resize', follow)

    return () => {
      document.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('scroll', follow, true)
      window.removeEventListener('resize', follow)
    }
  }, [open])

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !open) return
    // Only the picker closes, not the window it is in.
    e.preventDefault()
    e.stopPropagation()
    setOpen(false)
    button.current?.focus()
  }

  return (
    <span className="colour-picker">
      <button
        ref={button}
        type="button"
        className={className}
        style={children ? undefined : { background: value }}
        aria-label={`${label}: ${value}`}
        aria-expanded={open}
        title={label}
        onClick={() => setOpen((was) => !was)}
        onKeyDown={onKeyDown}
      >
        {children}
      </button>
      {open && (
        <div
          ref={panel}
          popover="manual"
          className="colour-panel"
          role="dialog"
          aria-label={label}
          onKeyDown={onKeyDown}
        >
          <ColourPanel value={value} onChange={onChange} />
        </div>
      )}
    </span>
  )
}

interface AreaProps {
  className: string
  label: string
  /** Where the handle is, from 0 to 1. */
  x: number
  y?: number
  background: string
  /** The colour under the handle. */
  handle: string
  onMove: (x: number, y: number) => void
}

const share = (value: number) => Math.min(1, Math.max(0, value))
const STEPS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

/** A field, or a bar, with a handle to drag. The arrow keys move it too. */
export function DragArea({ className, label, x, y = 0.5, background, handle, onMove }: AreaProps) {
  const at = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    onMove(share((e.clientX - box.left) / box.width), share((e.clientY - box.top) / box.height))
  }
  return (
    <div
      className={className}
      style={{ background }}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(x * 100)}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        at(e)
      }}
      onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && at(e)}
      onKeyDown={(e) => {
        const step = STEPS[e.key]
        if (!step) return
        e.preventDefault()
        onMove(share(x + step[0] * 0.02), share(y + step[1] * 0.02))
      }}
    >
      <span className="colour-handle" style={{ left: `${x * 100}%`, top: `${y * 100}%`, background: handle }} />
    </div>
  )
}

interface EyeDropperApi {
  open: () => Promise<{ sRGBHex: string }>
}

/** Takes a colour from anywhere on the screen, in browsers that can. */
export function EyeDropper({ onPick }: { onPick: (hex: string) => void }) {
  const Api = (window as { EyeDropper?: new () => EyeDropperApi }).EyeDropper
  if (!Api) return null

  return (
    <button
      type="button"
      className="colour-dropper"
      title="Pick from the screen"
      aria-label="Pick from the screen"
      onClick={() => {
        // Pressing Escape gives up, which is not a problem.
        new Api().open().then(
          ({ sRGBHex }) => onPick(sRGBHex),
          () => {},
        )
      }}
    >
      <Pipette />
    </button>
  )
}
