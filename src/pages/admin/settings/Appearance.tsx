import { Check, Eye, Moon, Palette, Shapes, Sun, Type } from 'lucide-react'
import type { CSSProperties, Dispatch, SetStateAction } from 'react'
import type { Look, Mode, Palette as PaletteColours } from '../../../../shared/look'
import type { SiteSettings } from '../../../../shared/types'
import { chooseTheme } from '../../../look'
import { ACCENTS, PRESETS, type Preset } from '../../../options'
import { Button, Field, Switch, useTheme } from '../../../ui'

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

/** A ready-made look, drawn as a small page: light mode on the left, dark mode on the right. */
function LookTile({ preset, picked, onPick }: { preset: Preset; picked: boolean; onPick: () => void }) {
  const half = (palette: PaletteColours, accent: string) => (
    <span style={{ '--p-bg': palette.background, '--p-surface': palette.surface, '--p-ink': palette.ink, '--p-accent': accent } as CSSProperties}>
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

/** Colours, shapes and lettering. Changes show at once; they only reach visitors when saved. */
export function AppearanceCards({ form, setForm }: LookProps) {
  const look = form.look
  const theme = useTheme()
  const setLook = (change: Partial<Look>) => setForm((f) => ({ ...f, look: { ...f.look, ...change } }))
  const setAccent = (accent: string) => setForm((f) => ({ ...f, accent }))
  const isPicked = (preset: Preset) =>
    form.accent.toLowerCase() === preset.accent &&
    look.colours === preset.look.colours &&
    (look.colours === 'standard' || JSON.stringify([look.light, look.dark, look.accentDark]) === JSON.stringify([preset.look.light, preset.look.dark, preset.look.accentDark]))

  /** The colours of one mode. Only the modes visitors can end up in are offered. */
  const palette = (mode: Mode) => {
    const colours = look[mode]
    const setColour = (change: Partial<PaletteColours>) => setLook({ [mode]: { ...colours, ...change } })
    const Icon = mode === 'dark' ? Moon : Sun
    return (
      <div key={mode} className={`palette ${theme === mode ? 'shown' : ''}`}>
        <div className="palette-head">
          <span>
            <Icon /> {mode === 'dark' ? 'Dark mode' : 'Light mode'}
          </span>
          {look.scheme === 'auto' &&
            (theme === mode ? (
              <span className="muted small">Showing now</span>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => chooseTheme(mode)}>
                <Eye /> Show
              </Button>
            ))}
        </div>
        <div className="colour-row">
          <ColourPick label="Page" value={colours.background} onChange={(background) => setColour({ background })} />
          <ColourPick label="Panels" value={colours.surface} onChange={(surface) => setColour({ surface })} />
          <ColourPick label="Text" value={colours.ink} onChange={(ink) => setColour({ ink })} />
          {mode === 'dark' ? (
            <ColourPick label="Accent" value={look.accentDark || form.accent} onChange={(accentDark) => setLook({ accentDark })} />
          ) : (
            <ColourPick label="Accent" value={form.accent} onChange={setAccent} />
          )}
        </div>
      </div>
    )
  }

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
          <div className="look-tiles" style={{ marginTop: 8 }}>
            {PRESETS.map((preset) => (
              <LookTile key={preset.name} preset={preset} picked={isPicked(preset)} onPick={() => setForm((f) => ({ ...f, accent: preset.accent, look: { ...f.look, ...preset.look } }))} />
            ))}
          </div>
          <p className="muted small" style={{ marginTop: 8 }}>
            Every look comes with light and dark colours. Pick one, then change anything you like below.
          </p>
        </div>
        <div>
          <span className="label">Light or dark</span>
          <div style={{ marginTop: 8 }}>
            <Choice
              label="Light or dark"
              value={look.scheme}
              onPick={(scheme) => setLook({ scheme })}
              options={[
                ['auto', "Visitor's choice"],
                ['light', 'Always light'],
                ['dark', 'Always dark'],
              ]}
            />
          </div>
          <p className="muted small" style={{ marginTop: 8 }}>
            {look.scheme === 'auto' ? "Follows each visitor's device, with a light/dark switch in the header." : 'Everyone sees this one, and the switch in the header is hidden.'}
          </p>
        </div>
        <div>
          <span className="label">Colours</span>
          <div style={{ marginTop: 8 }}>
            <Choice
              label="Colours"
              value={look.colours}
              onPick={(colours) => setLook({ colours })}
              options={[
                ['standard', 'Standard'],
                ['custom', 'My own colours'],
              ]}
            />
          </div>
        </div>
        {look.colours === 'custom' ? (
          <>
            <div className="palettes">{(look.scheme === 'auto' ? (['light', 'dark'] as const) : [look.scheme]).map(palette)}</div>
            <p className="muted small">
              The shades in between are worked out for you.
              {look.scheme === 'auto' && ' "Show" switches this dashboard to that mode, so you see what you are changing.'}
            </p>
          </>
        ) : (
          <div className="field">
            <span className="label">Accent colour</span>
            <div className="color-field">
              <input type="color" value={form.accent} onChange={(e) => setAccent(e.target.value)} aria-label="Custom accent colour" />
              <div className="swatches">
                {ACCENTS.map((color) => (
                  <button key={color} type="button" className="swatch" style={{ background: color }} aria-label={`Use ${color}`} aria-pressed={form.accent.toLowerCase() === color} onClick={() => setAccent(color)} />
                ))}
              </div>
            </div>
          </div>
        )}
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
            <span className="label">Buttons</span>
            <div style={{ marginTop: 8 }}>
              <Choice label="Buttons" value={look.buttons} onPick={(buttons) => setLook({ buttons })} options={[['pill', 'Pill'], ['match', 'Like the corners']]} />
            </div>
          </div>
          <div>
            <span className="label">Panels</span>
            <div style={{ marginTop: 8 }}>
              <Choice label="Panels" value={look.panels} onPick={(panels) => setLook({ panels })} options={[['flat', 'Flat'], ['soft', 'Soft shadow'], ['raised', 'Raised']]} />
            </div>
          </div>
          <div>
            <span className="label">Headings</span>
            <div style={{ marginTop: 8 }}>
              <Choice label="Headings" value={look.headings} onPick={(headings) => setLook({ headings })} options={[['serif', 'Classic serif'], ['sans', 'Clean sans'], ['rounded', 'Rounded']]} />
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
        <Switch checked={look.heroGlow} onChange={(heroGlow) => setLook({ heroGlow })} title="Glow of colour at the top" description="A soft wash of your accent colour behind the main heading." />
        <Switch checked={form.showSteps} onChange={(showSteps) => setForm((f) => ({ ...f, showSteps }))} title='Show the "How it works" section' description="Three short steps that explain commissioning to new visitors." />
        <Switch checked={form.showCredit} onChange={(showCredit) => setForm((f) => ({ ...f, showCredit }))} title='Show "Made with ♥ using Kommi" in the footer' description="A small thank-you that helps other artists find this project. Entirely up to you." />
      </div>
    </>
  )
}
