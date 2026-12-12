import { Eye, EyeOff, Palette } from 'lucide-react'
import type { Look } from '../../../../../shared/look'
import { ACCENTS } from '../../../../look/options'
import { Button, ColourPicker } from '../../../../ui'
import { Choice, type LookProps } from '../LookParts'
import { FontsCard } from './Fonts'
import { PaletteEditor } from './PaletteEditor'
import type { PreviewProps } from './Preview'
import { ShapeCards } from './ShapeCards'
import { Themes } from './Themes'

export { Choice, type LookProps }

/** Colours, shapes and lettering. Changes show at once; they only reach visitors when saved. */
export function AppearanceCards({ form, setForm, preview, onPreview }: LookProps & PreviewProps) {
  const look = form.look
  const setLook = (change: Partial<Look>) => setForm((f) => ({ ...f, look: { ...f.look, ...change } }))
  const setAccent = (accent: string) => setForm((f) => ({ ...f, accent }))

  return (
    <>
      <div className="card pad stack">
        <div className="card-head" style={{ marginBottom: 0 }}>
          <h3>
            <Palette /> Colours
          </h3>
          <Button variant="secondary" size="sm" aria-pressed={preview} onClick={() => onPreview(!preview)}>
            {preview ? <EyeOff /> : <Eye />}
            {preview ? 'Hide preview' : 'Preview'}
          </Button>
        </div>
        <Themes form={form} setForm={setForm} />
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
              {(look.scheme === 'auto' ? (['light', 'dark'] as const) : [look.scheme]).map((mode) => (
                <PaletteEditor key={mode} mode={mode} form={form} setForm={setForm} />
              ))}
            </div>
            <p className="muted small">
              The shades in between are worked out for you, and links are kept readable whatever accent you pick.
              {look.scheme === 'auto' &&
                ' "Show" switches this dashboard to that mode, so you see what you are changing.'}
            </p>
          </>
        ) : (
          <div className="field">
            <span className="label">Accent colour</span>
            <div className="color-field">
              <ColourPicker label="Accent colour" value={form.accent} onChange={setAccent} />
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

      <FontsCard form={form} setForm={setForm} />
      <ShapeCards form={form} setForm={setForm} />
    </>
  )
}
