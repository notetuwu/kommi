import { Dropdown, Field } from '../../../ui'

interface NumberProps {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}

/** A number box. Anything outside the range is pulled into it. */
export function NumberField({ label, value, min, max, onChange }: NumberProps) {
  return (
    <Field label={label}>
      <input
        className="input"
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) => {
          const next = e.target.valueAsNumber
          if (!Number.isNaN(next)) onChange(Math.min(max, Math.max(min, Math.round(next))))
        }}
      />
    </Field>
  )
}

/** A slider, with its value beside the name. */
export function SliderField({ label, value, min, max, unit = '', onChange }: NumberProps & { unit?: string }) {
  return (
    <label className="stage-slider">
      <span>
        {label}
        <span className="muted tnum">
          {value}
          {unit}
        </span>
      </span>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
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
    <label className="stage-colour">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} />
      {label}
    </label>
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
