import { Download, Image, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { Look } from '../../../../shared/look'
import { api } from '../../../api'
import { UploadButton } from '../../../images'
import { backdropUrl } from '../../../look'
import { useSite } from '../../../site'
import { Button, Switch, useToast } from '../../../ui'
import { Choice, type LookProps } from './Appearance'

function Range({ label, hint, value, min, max, onChange }: { label: string; hint: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      <span className="range">
        <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
        <span className="tnum small" style={{ width: '3.2em', textAlign: 'right' }}>
          {value}%
        </span>
      </span>
      <span className="hint">{hint}</span>
    </label>
  )
}

/** A picture behind the public pages, and how much of it the page lets through. */
export function BackdropCard({ form, setForm }: LookProps) {
  const toast = useToast()
  const { setSettings } = useSite()
  const [busy, setBusy] = useState(false)
  const look = form.look
  const setLook = (change: Partial<Look>) => setForm((f) => ({ ...f, look: { ...f.look, ...change } }))

  /** The picture is stored the moment it is chosen; the sliders below are saved with everything else. */
  const store = async (action: () => Promise<{ look: Look }>, done: string) => {
    setBusy(true)
    try {
      const saved = await action()
      const backgroundImage = saved.look.backgroundImage
      setSettings((current) => ({ ...current, look: { ...current.look, backgroundImage } }))
      setLook({ backgroundImage })
      toast(done)
    } catch (err) {
      toast((err as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <Image /> Background picture
        </h3>
        <div className="row">
          {look.backgroundImage && (
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => void store(() => api.removeBackground(), 'Background removed')}>
              <Trash2 />
              Remove
            </Button>
          )}
          <UploadButton room={1} busy={busy} label={look.backgroundImage ? 'Replace' : 'Upload'} onFiles={(files) => void store(() => api.uploadBackground(files[0]), 'Background added')} />
        </div>
      </div>
      <p className="muted small">
        Shown behind your public pages, not in this dashboard. The page's panels sit in the middle of the screen, so the parts of a picture that matter
        belong at the sides.{' '}
        <a href="/background-template.png" download style={{ fontWeight: 600 }}>
          <Download style={{ width: 13, height: 13, verticalAlign: -2 }} /> Download the template
        </a>{' '}
        and paint over it: it marks what stays visible. A picture 2560 pixels wide or more looks sharp on large screens.
      </p>

      {look.backgroundImage && (
        <>
          <div className="backdrop-preview" style={{ backgroundImage: `url("${backdropUrl(look.backgroundImage)}")`, backgroundSize: look.backgroundFit === 'tile' ? '25%' : 'cover', backgroundRepeat: look.backgroundFit === 'tile' ? 'repeat' : 'no-repeat' }}>
            <div className="card" style={{ background: `color-mix(in srgb, var(--surface) ${look.panelOpacity}%, transparent)`, backdropFilter: look.panelBlur && look.panelOpacity < 100 ? 'blur(8px)' : 'none' }}>
              <strong>A panel on your page</strong>
              <p className="muted small">This is how text sits on top of your picture.</p>
            </div>
          </div>
          <div className="form-grid">
            <Range label="Soften the picture" hint="Lays your page colour over it, so text and panels stand out." value={look.veil} min={0} max={95} onChange={(veil) => setLook({ veil })} />
            <Range label="How solid the panels are" hint="Lower lets more of the picture show through them." value={look.panelOpacity} min={40} max={100} onChange={(panelOpacity) => setLook({ panelOpacity })} />
          </div>
          <div>
            <span className="label">Size</span>
            <div style={{ marginTop: 8 }}>
              <Choice label="Size" value={look.backgroundFit} onPick={(backgroundFit) => setLook({ backgroundFit })} options={[['cover', 'Fill the screen'], ['tile', 'Repeat as a pattern']]} />
            </div>
          </div>
          <Switch checked={look.backgroundFixed} onChange={(backgroundFixed) => setLook({ backgroundFixed })} title="Keep the picture still" description="The page scrolls over it. When off, the picture scrolls along with the page." />
          <Switch checked={look.panelBlur} onChange={(panelBlur) => setLook({ panelBlur })} title="Frosted panels" description="Panels blur what is behind them, which keeps text easy to read." />
        </>
      )}
    </div>
  )
}
