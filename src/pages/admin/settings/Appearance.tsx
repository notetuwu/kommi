import { Palette, Shapes, Type } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import type { Look } from '../../../../shared/look'
import type { SiteSettings } from '../../../../shared/types'
import { ACCENTS, PRESETS } from '../../../options'
import { Field, Switch } from '../../../ui'

export interface LookProps {
  form: SiteSettings
  setForm: Dispatch<SetStateAction<SiteSettings>>
}

/** One row of mutually exclusive choices. */
export function Choice<T extends string>({ value, options, onPick, label }: { value: T; options: [T, string][]; onPick: (value: T) => void; label: string }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(([key, name]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onPick(key)}>
          {name}
        </button>
      ))}
    </div>
  )
}

function ColourPick({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="colour-pick">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} />
      <span>
        <strong style={{ fontWeight: 600 }}>{label}</strong>
        <span className="muted small" style={{ display: 'block' }}>
          {value}
        </span>
      </span>
    </label>
  )
}

/** Colours, shapes and lettering. Changes show at once; they only reach visitors when saved. */
export function AppearanceCards({ form, setForm }: LookProps) {
  const look = form.look
  const setLook = (change: Partial<Look>) => setForm((f) => ({ ...f, look: { ...f.look, ...change } }))

  return (
    <>
      <div className="card pad stack">
        <div className="card-head" style={{ marginBottom: 0 }}>
          <h3>
            <Palette /> Colours
          </h3>
        </div>
        <div>
          <span className="label">Start from a ready-made look</span>
          <div className="row wrap" style={{ marginTop: 8 }}>
            {PRESETS.map((preset) => (
              <button key={preset.name} type="button" className="chip" style={{ cursor: 'pointer', gap: 8, display: 'inline-flex', alignItems: 'center' }} onClick={() => setForm((f) => ({ ...f, accent: preset.accent, look: { ...f.look, ...preset.look } }))}>
                <span style={{ width: 14, height: 14, borderRadius: 99, background: preset.accent, boxShadow: `0 0 0 3px ${preset.look.background ?? '#faf7f3'}, 0 0 0 4px var(--line)` }} />
                {preset.name}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="label">Light or dark</span>
          <div style={{ marginTop: 8 }}>
            <Choice
              label="Colour scheme"
              value={look.scheme}
              onPick={(scheme) => setLook({ scheme })}
              options={[
                ['auto', "Visitor's choice"],
                ['light', 'Always light'],
                ['dark', 'Always dark'],
                ['custom', 'My own colours'],
              ]}
            />
          </div>
          <p className="muted small" style={{ marginTop: 8 }}>
            {look.scheme === 'auto'
              ? "Follows each visitor's device, with a light/dark switch in the header."
              : look.scheme === 'custom'
                ? 'Everyone sees the colours you pick here. The shades in between are worked out for you.'
                : 'Everyone sees this one, and the switch in the header is hidden.'}
          </p>
        </div>
        {look.scheme === 'custom' && (
          <div className="colour-row">
            <ColourPick label="Page" value={look.background} onChange={(background) => setLook({ background })} />
            <ColourPick label="Panels" value={look.surface} onChange={(surface) => setLook({ surface })} />
            <ColourPick label="Text" value={look.ink} onChange={(ink) => setLook({ ink })} />
          </div>
        )}
        <div className="field">
          <span className="label">Accent colour</span>
          <div className="color-field">
            <input type="color" value={form.accent} onChange={(e) => setForm((f) => ({ ...f, accent: e.target.value }))} aria-label="Custom accent colour" />
            <div className="swatches">
              {ACCENTS.map((color) => (
                <button key={color} type="button" className="swatch" style={{ background: color }} aria-label={`Use ${color}`} aria-pressed={form.accent.toLowerCase() === color} onClick={() => setForm((f) => ({ ...f, accent: color }))} />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card pad stack">
        <div className="card-head" style={{ marginBottom: 0 }}>
          <h3>
            <Shapes /> Shapes and lettering
          </h3>
        </div>
        <div className="form-grid">
          <div>
            <span className="label">Corners</span>
            <div style={{ marginTop: 8 }}>
              <Choice label="Corners" value={look.corners} onPick={(corners) => setLook({ corners })} options={[['sharp', 'Sharp'], ['soft', 'Soft'], ['round', 'Round']]} />
            </div>
          </div>
          <div>
            <span className="label">Headings</span>
            <div style={{ marginTop: 8 }}>
              <Choice label="Headings" value={look.headings} onPick={(headings) => setLook({ headings })} options={[['serif', 'Classic serif'], ['sans', 'Clean sans']]} />
            </div>
          </div>
        </div>
      </div>

      <div className="card pad stack">
        <div className="card-head" style={{ marginBottom: 0 }}>
          <h3>
            <Type /> Home page
          </h3>
        </div>
        <Field label="Main heading" optional hint={`Empty shows "Art commissions by ${form.artistName}", in each visitor's language. Your own text is shown as written.`}>
          <input className="input" value={form.heroTitle} onChange={(e) => setForm((f) => ({ ...f, heroTitle: e.target.value }))} maxLength={80} placeholder={`Art commissions by ${form.artistName}`} />
        </Field>
        <Switch checked={form.showSteps} onChange={(showSteps) => setForm((f) => ({ ...f, showSteps }))} title='Show the "How it works" section' description="Three short steps that explain commissioning to new visitors." />
        <Switch checked={form.showCredit} onChange={(showCredit) => setForm((f) => ({ ...f, showCredit }))} title='Show "Made with ♥ using Commissions" in the footer' description="A small thank-you that helps other artists find this project. Entirely up to you." />
      </div>
    </>
  )
}
