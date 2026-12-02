import { AppWindow, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { api } from '../../../api'
import { UploadButton } from '../../../images'
import { iconUrl } from '../../../look'
import { useSite } from '../../../site'
import { Button, useToast } from '../../../ui'
import type { LookProps } from './Appearance'

/** The small picture in the browser tab, in bookmarks and on a phone's home screen. */
export function IconCard({ form, setForm }: LookProps) {
  const toast = useToast()
  const { setSettings } = useSite()
  const [busy, setBusy] = useState(false)
  const icon = form.look.icon

  /** Like the background picture, the icon is stored the moment it is chosen. */
  const store = async (action: () => Promise<{ look: { icon: string } }>, done: string) => {
    setBusy(true)
    try {
      const saved = (await action()).look.icon
      setSettings((current) => ({ ...current, look: { ...current.look, icon: saved } }))
      setForm((f) => ({ ...f, look: { ...f.look, icon: saved } }))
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
          <AppWindow /> App icon
        </h3>
      </div>
      <p className="muted small">
        The small picture in the browser tab, in bookmarks and on a phone's home screen when someone adds your site there. A square picture of 512 pixels or
        more works best; other shapes are fitted in whole.
      </p>
      <div className="row" style={{ gap: 14 }}>
        <img className="icon-thumb" src={iconUrl(icon)} alt="Current app icon" />
        <div className="stack" style={{ gap: 8 }}>
          <div className="row">
            <UploadButton room={1} busy={busy} label={icon ? 'Replace' : 'Upload'} onFiles={(files) => void store(() => api.uploadIcon(files[0]), 'App icon changed')} />
            {icon && (
              <Button variant="ghost" size="sm" disabled={busy} onClick={() => void store(() => api.removeIcon(), 'App icon removed')}>
                <Trash2 />
                Remove
              </Button>
            )}
          </div>
          {!icon && <span className="muted small">This is the built-in icon.</span>}
        </div>
      </div>
    </div>
  )
}
