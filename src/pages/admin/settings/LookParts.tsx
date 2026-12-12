import { Check } from 'lucide-react'
import { type CSSProperties, type Dispatch, type SetStateAction, useId } from 'react'
import type { Palette as PaletteColours } from '../../../../shared/look'
import type { SiteSettings } from '../../../../shared/types'
import type { Preset } from '../../../look/options'
import { ColourPicker, Slider } from '../../../ui'

/* The small pieces the Appearance settings are built from. */

export interface LookProps {
  form: SiteSettings
  setForm: Dispatch<SetStateAction<SiteSettings>>
}

/** One row of mutually exclusive choices. */
export function Choice<T extends string>({
  value,
  options,
  onPick,
  label,
}: {
  value: T
  options: [T, string][]
  onPick: (value: T) => void
  label: string
}) {
  return (
    <fieldset className="segmented" aria-label={label}>
      {options.map(([key, name]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onPick(key)}>
          {name}
        </button>
      ))}
    </fieldset>
  )
}

export function ColourPick({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="colour-pick">
      <ColourPicker label={label} value={value} onChange={onChange} />
      <span>
        <strong style={{ fontWeight: 600 }}>{label}</strong>
        <span className="muted small" style={{ display: 'block' }}>
          {value}
        </span>
      </span>
    </div>
  )
}

/** A colour that is worked out unless the artist picks their own. */
export function AutoPick({
  label,
  hint,
  value,
  auto,
  onChange,
}: {
  label: string
  hint: string
  /** The artist's own colour, '' while it is worked out. */
  value: string
  /** What it is worked out to right now. */
  auto: string
  onChange: (value: string) => void
}) {
  return (
    <div className="colour-pick" title={hint}>
      <ColourPicker label={label} value={value || auto} onChange={onChange} />
      <span>
        <strong style={{ fontWeight: 600 }}>{label}</strong>
        <span className="muted small" style={{ display: 'block' }}>
          {value ? (
            <>
              {value} ·{' '}
              <button type="button" className="link-button" onClick={() => onChange('')}>
                automatic
              </button>
            </>
          ) : (
            'Automatic'
          )}
        </span>
      </span>
    </div>
  )
}

/** A ready-made look, drawn as a small page: light mode on the left, dark mode on the right. */
export function LookTile({ preset, picked, onPick }: { preset: Preset; picked: boolean; onPick: () => void }) {
  const half = (palette: PaletteColours, accent: string) => (
    <span
      style={
        {
          '--p-bg': palette.background,
          '--p-surface': palette.surface,
          '--p-ink': palette.ink,
          '--p-accent': accent,
        } as CSSProperties
      }
    >
      <i>
        <b />
        <b />
        <b />
      </i>
    </span>
  )
  return (
    <button type="button" className="look-tile" aria-pressed={picked} onClick={onPick}>
      <span className="look-art" aria-hidden="true">
        {half(preset.look.light, preset.accent)}
        {half(preset.look.dark, preset.look.accentDark || preset.accent)}
      </span>
      <span className="name">
        {preset.name}
        {picked && <Check />}
      </span>
    </button>
  )
}

export function Range({
  label,
  hint,
  value,
  min,
  max,
  unit = '%',
  onChange,
}: {
  label: string
  hint: string
  value: number
  min: number
  max: number
  /** What the number counts, written after it. */
  unit?: string
  onChange: (value: number) => void
}) {
  const id = useId()
  return (
    <label className="field" htmlFor={id}>
      <span className="label">{label}</span>
      <span className="range">
        <Slider id={id} min={min} max={max} value={value} onChange={onChange} />
        <span className="tnum small" style={{ width: '3.2em', textAlign: 'right' }}>
          {value}
          {unit}
        </span>
      </span>
      <span className="hint">{hint}</span>
    </label>
  )
}
