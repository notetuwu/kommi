import { useId, useState } from 'react'
import { ColourPicker, Dropdown, Field, Slider } from '../../../../ui'

interface NumberProps {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}

interface Focus {
  onFocus?: () => void
  onBlur?: () => void
}

/** A number box. It takes effect while typing, as soon as the number fits the range. */
export function NumberField({ label, value, min, max, onChange, onFocus, onBlur }: NumberProps & Focus) {
  /** What is in the box while it is being used; it may be half a number. */
  const [typed, setTyped] = useState<string | null>(null)
  const take = (text: string) => {
    const next = Math.round(Number(text))
    if (text.trim() !== '' && next >= min && next <= max && next !== value) onChange(next)
  }

  return (
    <Field label={label}>
      <input
        className="input"
        type="number"
        min={min}
        max={max}
        value={typed ?? value}
        onFocus={onFocus}
        onChange={(e) => {
          setTyped(e.target.value)
          take(e.target.value)
        }}
        onBlur={() => {
          setTyped(null)
          onBlur?.()
        }}
      />
    </Field>
  )
}

/** A slider, with its value beside the name. */
export function SliderField({ label, value, min, max, unit = '', onChange }: NumberProps & { unit?: string }) {
  const id = useId()
  return (
    <label className="stage-slider" htmlFor={id}>
      <span>
        {label}
        <span className="muted tnum">
          {value}
          {unit}
        </span>
      </span>
      <Slider id={id} min={min} max={max} value={value} onChange={onChange} />
    </label>
  )
}

interface ColourProps {
  label: string
  value: string
  onChange: (value: string) => void
}

export function ColourField({ label, value, onChange }: ColourProps) {
  return (
    <div className="stage-colour">
      <ColourPicker label={label} value={value} onChange={onChange} />
      {label}
    </div>
  )
}

interface PickProps<T extends string | number> {
  label: string
  value: T
  options: [T, string][]
  onChange: (value: T) => void
}

export function PickField<T extends string | number>({ label, value, options, onChange }: PickProps<T>) {
  return (
    <Field label={label}>
      <Dropdown
        variant="field"
        label={label}
        value={value}
        options={options.map(([key, name]) => ({ value: key, name }))}
        onPick={onChange}
      />
    </Field>
  )
}
