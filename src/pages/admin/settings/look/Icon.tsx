import { AppWindow, Trash2 } from 'lucide-react'
import { useCallback, useState } from 'react'
import { api } from '../../../../api'
import { useSave } from '../../../../api/save'
import { iconUrl } from '../../../../look/look'
import { UploadButton } from '../../../../pictures/images'
import { useSite } from '../../../../site'
import { Button } from '../../../../ui'
import type { LookProps } from './Appearance'
import { IconEditor } from './IconEditor'

/** The small picture in the browser tab, in bookmarks and on a phone's home screen. */
export function IconCard({ form, setForm }: LookProps) {
  const { setSettings } = useSite()
  const icon = form.look.icon

  /** Like the background picture, the icon is stored the moment it is chosen. */
  const keep = ({ look: { icon, iconAnimated } }: { look: { icon: string; iconAnimated: boolean } }) => {
    setSettings((current) => ({ ...current, look: { ...current.look, icon, iconAnimated } }))
    setForm((f) => ({ ...f, look: { ...f.look, icon, iconAnimated } }))
  }

  const upload = useSave({ save: api.uploadIcon, done: 'App icon changed', onSaved: keep })
  const remove = useSave({ save: api.removeIcon, done: 'App icon removed', onSaved: keep })
  const busy = upload.isPending || remove.isPending
  /** The picture that was just chosen, while it is being arranged. */
  const [chosen, setChosen] = useState<File | null>(null)
  const { mutate } = upload
  const store = useCallback(
    (file: File) => {
      setChosen(null)
      mutate(file)
    },
    [mutate],
  )

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <AppWindow /> App icon
        </h3>
      </div>
      <p className="muted small">
        The small picture in the browser tab, in bookmarks and on a phone's home screen when someone adds your site
        there. A picture of 512 pixels or more works best. After choosing one you can move it, zoom in and round its
        corners. A moving GIF works too: it keeps moving in browsers that show moving tab icons (Firefox), and others
        show its first frame.
      </p>
      <div className="row" style={{ gap: 14 }}>
        <img className="icon-thumb" src={iconUrl(icon, form.look.iconAnimated)} alt="Current app icon" />
        <div className="stack" style={{ gap: 8 }}>
          <div className="row">
            <UploadButton
              room={1}
              busy={busy}
              label={icon ? 'Replace' : 'Upload'}
              // A GIF is stored as it is, so that it keeps moving; arranging it would leave a still picture.
              onFiles={(files) => (files[0].type === 'image/gif' ? store(files[0]) : setChosen(files[0]))}
            />
            {icon && (
              <Button variant="ghost" size="sm" disabled={busy} onClick={() => remove.mutate()}>
                <Trash2 />
                Remove
              </Button>
            )}
          </div>
          {!icon && <span className="muted small">This is the built-in icon.</span>}
        </div>
      </div>
      {chosen && <IconEditor file={chosen} onClose={() => setChosen(null)} onDone={store} />}
    </div>
  )
}
