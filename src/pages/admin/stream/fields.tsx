import { useId, useState } from 'react'
import { ColourPicker, Dropdown, Field, Slider } from '../../../ui'

interface NumberProps {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}

/** A number box. It takes effect on Enter or on leaving it, as half a number would be a wrong one. */
export function NumberField({ label, value, min, max, onChange }: NumberProps) {
  const [typed, setTyped] = useState<string | null>(null)
  const take = (text: string) => {
    setTyped(null)
    const next = Number(text)
    if (text.trim() === '' || Number.isNaN(next)) return
    const fitting = Math.min(max, Math.max(min, Math.round(next)))
    if (fitting !== value) onChange(fitting)
  }
  return (
    <Field label={label}>
      <input
        className="input"
        type="number"
        min={min}
        max={max}
        value={typed ?? value}
        onChange={(e) => {
          // The little arrows of the box change it without typing, and take effect at once.
          if ((e.nativeEvent as InputEvent).inputType) setTyped(e.target.value)
          else take(e.target.value)
        }}
        onBlur={() => typed !== null && take(typed)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && typed !== null) take(typed)
          if (e.key === 'Escape') setTyped(null)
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
