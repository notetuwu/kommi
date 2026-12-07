import { Eye, Moon, RotateCcw, Sun, TriangleAlert, Wand2 } from 'lucide-react'
import { DEFAULT_SETTINGS, type Mode, type Palette, STANDARD_DARK, STANDARD_LIGHT } from '../../../../../shared/types'
import { colourWarnings, contrast, READABLE, shades } from '../../../../look/contrast'
import { chooseTheme } from '../../../../look/look'
import { accentIdeas, paletteFrom, readableText } from '../../../../look/suggest'
import { Button, useTheme } from '../../../../ui'
import { AutoPick, ColourPick, type LookProps } from '../LookParts'

/** The colours of one mode: the four main ones, the finer ones that are otherwise worked out, and a way back. */
export function PaletteEditor({ mode, form, setForm }: LookProps & { mode: Mode }) {
  const look = form.look
  const theme = useTheme()
  const colours = look[mode]
  const accent = mode === 'dark' ? look.accentDark || form.accent : form.accent
  const worked = shades(colours, accent, mode)
  const warnings = colourWarnings(colours, accent, mode)
  const textIsHard =
    contrast(colours.ink, colours.surface) < READABLE || contrast(colours.ink, colours.background) < READABLE
  const Icon = mode === 'dark' ? Moon : Sun
  const name = mode === 'dark' ? 'Dark mode' : 'Light mode'

  const setColour = (change: Partial<Palette>) =>
    setForm((f) => ({ ...f, look: { ...f.look, [mode]: { ...f.look[mode], ...change } } }))
  const setAccent = (value: string) =>
    setForm((f) => (mode === 'dark' ? { ...f, look: { ...f.look, accentDark: value } } : { ...f, accent: value }))
  /** Back to the built-in colours of this mode. The other mode is left alone. */
  const reset = () =>
    setForm((f) =>
      mode === 'dark'
        ? { ...f, look: { ...f.look, dark: STANDARD_DARK, accentDark: '' } }
        : { ...f, accent: DEFAULT_SETTINGS.accent, look: { ...f.look, light: STANDARD_LIGHT } },
    )

  const standard = mode === 'dark' ? STANDARD_DARK : STANDARD_LIGHT
  const untouched =
    JSON.stringify(colours) === JSON.stringify(standard) &&
    (mode === 'dark' ? !look.accentDark : form.accent.toLowerCase() === DEFAULT_SETTINGS.accent)

  return (
    <div className={`palette ${theme === mode ? 'shown' : ''}`}>
      <div className="palette-head">
        <span>
          <Icon /> {name}
        </span>
        <span className="row" style={{ gap: 2 }}>
          {look.scheme === 'auto' &&
            (theme === mode ? (
              <span className="muted small" style={{ marginRight: 6 }}>
                Showing now
              </span>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => chooseTheme(mode)}>
                <Eye /> Show
              </Button>
            ))}
          <Button
            variant="ghost"
            size="sm"
            disabled={untouched}
            title={`Put the standard colours back for ${name.toLowerCase()} only`}
            onClick={reset}
          >
            <RotateCcw /> Reset
          </Button>
        </span>
      </div>
      <div className="colour-row">
        <ColourPick label="Page" value={colours.background} onChange={(background) => setColour({ background })} />
        <ColourPick label="Panels" value={colours.surface} onChange={(surface) => setColour({ surface })} />
        <ColourPick label="Text" value={colours.ink} onChange={(ink) => setColour({ ink })} />
        <ColourPick label="Accent" value={accent} onChange={setAccent} />
      </div>
      <div className="palette-ideas">
        <span className="muted small">Accents that go with this page</span>
        <span className="swatches">
          {accentIdeas(colours, accent, mode).map((idea) => (
            <button
              key={idea}
              type="button"
              className="swatch"
              style={{ background: idea }}
              aria-label={`Use ${idea} as the accent`}
              title={`Use ${idea} as the accent`}
              aria-pressed={accent.toLowerCase() === idea}
              onClick={() => setAccent(idea)}
            />
          ))}
        </span>
        <Button
          variant="ghost"
          size="sm"
          title="Sets page, panels and text to soft shades of the accent colour"
          onClick={() => setColour(paletteFrom(accent, mode))}
        >
          <Wand2 /> Match the page to the accent
        </Button>
      </div>
      <div className="palette-fine">
        <span className="muted small">Finer colours, worked out for you unless you pick your own</span>
        <div className="colour-row">
          <AutoPick
            label="Links"
            hint="Links and whatever is picked or highlighted. Worked out from the accent so it stays readable."
            value={colours.link}
            auto={worked.link}
            onChange={(link) => setColour({ link })}
          />
          <AutoPick
            label="Quiet text"
            hint="Hints and less important text."
            value={colours.muted}
            auto={worked.muted}
            onChange={(muted) => setColour({ muted })}
          />
          <AutoPick
            label="Lines"
            hint="Borders and dividers."
            value={colours.line}
            auto={worked.line}
            onChange={(line) => setColour({ line })}
          />
          <AutoPick
            label="Home glow"
            hint="The soft wash of colour behind the main heading on the home page. Normally your accent."
            value={colours.glow}
            auto={worked.glow}
            onChange={(glow) => setColour({ glow })}
          />
        </div>
      </div>
      {warnings.length > 0 && (
        <ul className="palette-warnings">
          {warnings.map((warning) => (
            <li key={warning}>
              <TriangleAlert /> {warning}
            </li>
          ))}
          {textIsHard && (
            <li>
              <Button variant="secondary" size="sm" onClick={() => setColour({ ink: readableText(colours) })}>
                <Wand2 /> Use a readable text colour
              </Button>
            </li>
          )}
        </ul>
      )}
    </div>
  )
}
