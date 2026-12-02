import { Eye, Moon, Palette, Sun } from 'lucide-react'
import type { Look, Mode, Palette as PaletteColours } from '../../../../shared/look'
import { chooseTheme } from '../../../look'
import { ACCENTS, PRESETS, type Preset } from '../../../options'
import { Button, useTheme } from '../../../ui'
import { Choice, ColourPick, type LookProps, LookTile } from './LookParts'
import { ShapeCards } from './ShapeCards'

export { Choice, type LookProps }

/** Colours, shapes and lettering. Changes show at once; they only reach visitors when saved. */
export function AppearanceCards({ form, setForm }: LookProps) {
  const look = form.look
  const theme = useTheme()
  const setLook = (change: Partial<Look>) => setForm((f) => ({ ...f, look: { ...f.look, ...change } }))
  const setAccent = (accent: string) => setForm((f) => ({ ...f, accent }))
  const isPicked = (preset: Preset) =>
    form.accent.toLowerCase() === preset.accent &&
    look.colours === preset.look.colours &&
    (look.colours === 'standard' ||
      JSON.stringify([look.light, look.dark, look.accentDark]) ===
        JSON.stringify([preset.look.light, preset.look.dark, preset.look.accentDark]))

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
            <ColourPick
              label="Accent"
              value={look.accentDark || form.accent}
              onChange={(accentDark) => setLook({ accentDark })}
            />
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
              <LookTile
                key={preset.name}
                preset={preset}
                picked={isPicked(preset)}
                onPick={() => setForm((f) => ({ ...f, accent: preset.accent, look: { ...f.look, ...preset.look } }))}
              />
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
            {look.scheme === 'auto'
              ? "Follows each visitor's device, with a light/dark switch in the header."
              : 'Everyone sees this one, and the switch in the header is hidden.'}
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
            <div className="palettes">
              {(look.scheme === 'auto' ? (['light', 'dark'] as const) : [look.scheme]).map(palette)}
            </div>
            <p className="muted small">
              The shades in between are worked out for you.
              {look.scheme === 'auto' &&
                ' "Show" switches this dashboard to that mode, so you see what you are changing.'}
            </p>
          </>
        ) : (
          <div className="field">
            <span className="label">Accent colour</span>
            <div className="color-field">
              <input
                type="color"
                value={form.accent}
                onChange={(e) => setAccent(e.target.value)}
                aria-label="Custom accent colour"
              />
              <div className="swatches">
                {ACCENTS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className="swatch"
                    style={{ background: color }}
                    aria-label={`Use ${color}`}
                    aria-pressed={form.accent.toLowerCase() === color}
                    onClick={() => setAccent(color)}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <ShapeCards form={form} setForm={setForm} />
    </>
  )
}
