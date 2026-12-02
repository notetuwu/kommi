import { Download, Image, Moon, Sun, Trash2 } from 'lucide-react'
import type { Look, Mode } from '../../../../shared/look'
import { api } from '../../../api'
import { useSave } from '../../../api/save'
import { UploadButton } from '../../../images'
import { backdropUrl } from '../../../look'
import { useSite } from '../../../site'
import { Button, Switch, useTheme } from '../../../ui'
import { Choice, type LookProps, Range } from './LookParts'

/** A picture behind the public pages, and how much of it the page lets through. */
export function BackdropCard({ form, setForm }: LookProps) {
  const { setSettings } = useSite()
  const theme = useTheme()
  const look = form.look
  const setLook = (change: Partial<Look>) => setForm((f) => ({ ...f, look: { ...f.look, ...change } }))

  /** The picture is stored the moment it is chosen; the sliders below are saved with everything else. */
  const keep = ({ look: { backgroundImage, backgroundImageDark } }: { look: Look }) => {
    setSettings((current) => ({ ...current, look: { ...current.look, backgroundImage, backgroundImageDark } }))
    setLook({ backgroundImage, backgroundImageDark })
  }
  const upload = useSave({
    save: ({ image, mode }: { image: File; mode: Mode }) => api.uploadBackground(image, mode),
    done: 'Background added',
    onSaved: keep,
  })
  const remove = useSave({ save: api.removeBackground, done: 'Background removed', onSaved: keep })
  const busy = upload.isPending || remove.isPending

  const any = !!(look.backgroundImage || look.backgroundImageDark)

  /** One of the two pictures: what is there now, and the buttons to change it. */
  const slot = (mode: Mode) => {
    const own = mode === 'dark' ? look.backgroundImageDark : look.backgroundImage
    const other = mode === 'dark' ? look.backgroundImage : look.backgroundImageDark
    const Icon = mode === 'dark' ? Moon : Sun
    return (
      <div className="backdrop-slot">
        <strong className="row" style={{ gap: 8 }}>
          <Icon style={{ width: 16, height: 16 }} /> {mode === 'dark' ? 'Dark mode' : 'Light mode'}
        </strong>
        <div
          className={`backdrop-thumb ${own || other ? 'filled' : ''}`}
          style={
            own || other
              ? { backgroundImage: `url("${backdropUrl(own || other)}")`, opacity: own ? 1 : 0.55 }
              : undefined
          }
        >
          {!own && !other && 'No picture'}
        </div>
        {!own && other && (
          <span className="muted small">
            Uses the {mode === 'dark' ? 'light' : 'dark'} mode picture until it gets its own.
          </span>
        )}
        <div className="row">
          <UploadButton
            room={1}
            busy={busy}
            label={own ? 'Replace' : 'Upload'}
            onFiles={(files) => upload.mutate({ image: files[0], mode })}
          />
          {own && (
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => remove.mutate(mode)}>
              <Trash2 />
              Remove
            </Button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <Image /> Background picture
        </h3>
      </div>
      <p className="muted small">
        Shown behind your public pages, not in this dashboard. The page's panels sit in the middle of the screen, so the
        parts of a picture that matter belong at the sides.{' '}
        <a href="/background-template.png" download style={{ fontWeight: 600 }}>
          <Download style={{ width: 13, height: 13, verticalAlign: -2 }} /> Download the template
        </a>{' '}
        and paint over it: it marks what stays visible. A picture 2560 pixels wide or more looks sharp on large screens.
      </p>
      <div className="backdrop-slots">
        {slot('light')}
        {slot('dark')}
      </div>
      <p className="muted small">
        A bright picture rarely suits dark mode, so each mode can have its own. One picture alone is used for both.
      </p>

      {any && (
        <>
          <span className="label">How it looks in {theme} mode</span>
          <div
            className="backdrop-preview"
            style={{
              backgroundSize: look.backgroundFit === 'tile' ? '25%' : 'cover',
              backgroundRepeat: look.backgroundFit === 'tile' ? 'repeat' : 'no-repeat',
            }}
          >
            <div
              className="card"
              style={{
                background: `color-mix(in srgb, var(--surface) ${look.panelOpacity}%, transparent)`,
                backdropFilter: look.panelBlur && look.panelOpacity < 100 ? 'blur(8px)' : 'none',
              }}
            >
              <strong>A panel on your page</strong>
              <p className="muted small">This is how text sits on top of your picture.</p>
            </div>
          </div>
          <div className="form-grid">
            <Range
              label="Soften the picture"
              hint="Lays your page colour over it, so text and panels stand out."
              value={look.veil}
              min={0}
              max={95}
              onChange={(veil) => setLook({ veil })}
            />
            <Range
              label="How solid the panels are"
              hint="Lower lets more of the picture show through them."
              value={look.panelOpacity}
              min={40}
              max={100}
              onChange={(panelOpacity) => setLook({ panelOpacity })}
            />
          </div>
          <div>
            <span className="label">Size</span>
            <div style={{ marginTop: 8 }}>
              <Choice
                label="Size"
                value={look.backgroundFit}
                onPick={(backgroundFit) => setLook({ backgroundFit })}
                options={[
                  ['cover', 'Fill the screen'],
                  ['tile', 'Repeat as a pattern'],
                ]}
              />
            </div>
          </div>
          <Switch
            checked={look.backgroundFixed}
            onChange={(backgroundFixed) => setLook({ backgroundFixed })}
            title="Keep the picture still"
            description="The page scrolls over it. When off, the picture scrolls along with the page."
          />
          <Switch
            checked={look.panelBlur}
            onChange={(panelBlur) => setLook({ panelBlur })}
            title="Frosted panels"
            description="Panels blur what is behind them, which keeps text easy to read."
          />
        </>
      )}
    </div>
  )
}
