import type { CSSProperties } from 'react'

interface Props {
  /** Ties it to its label. */
  id: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}

/** A slider in the site's own look. Underneath it is a normal one, so labels and the keyboard work as usual. */
export function Slider({ id, value, min, max, onChange }: Props) {
  const share = Math.min(1, Math.max(0, (value - min) / (max - min)))
  return (
    <input
      id={id}
      type="range"
      className="slider"
      min={min}
      max={max}
      value={value}
      style={{ '--share': share } as CSSProperties}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  )
}
