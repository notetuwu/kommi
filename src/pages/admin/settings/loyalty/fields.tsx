import { useEffect, useRef, useState } from 'react'
import { fromCents, toCents } from '../../../../lib'

/* The two kinds of number box the loyalty settings use. Each keeps what is being typed, and follows a
   value that changes from outside (Undo, or the rewards being put in order on saving). */

/** Typed text that follows `value` whenever the box is not being typed in. */
function useTyped(value: string) {
  const ref = useRef<HTMLInputElement>(null)
  const [text, setText] = useState(value)

  useEffect(() => {
    if (document.activeElement !== ref.current) setText(value)
  }, [value])

  return { ref, text, setText }
}

/** A whole number between `min` and `max`. Out of range is put right when the box is left. */
export function WholeInput({
  value,
  min,
  max,
  onChange,
  label,
}: {
  value: number
  min: number
  max: number
  onChange: (value: number) => void
  label?: string
}) {
  const { ref, text, setText } = useTyped(String(value))
  const settle = () => {
    const next = Math.min(max, Math.max(min, Math.round(Number(text)) || min))

    setText(String(next))
    onChange(next)
  }

  return (
    <input
      ref={ref}
      className="input"
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      value={text}
      aria-label={label}
      onChange={(e) => {
        setText(e.target.value)
        const typed = Number(e.target.value)
        if (Number.isInteger(typed) && typed >= min && typed <= max) onChange(typed)
      }}
      onBlur={settle}
    />
  )
}

/** An amount of money, typed like 10 or 10.50, kept in cents. */
export function MoneyInput({
  value,
  onChange,
  label,
}: {
  value: number
  onChange: (cents: number) => void
  label?: string
}) {
  const { ref, text, setText } = useTyped(fromCents(value))

  return (
    <input
      ref={ref}
      className="input"
      type="text"
      inputMode="decimal"
      value={text}
      aria-label={label}
      onChange={(e) => {
        setText(e.target.value)
        const cents = toCents(e.target.value)
        if (cents !== null) onChange(cents)
      }}
      onBlur={() => setText(fromCents(value))}
    />
  )
}
