import { Download, Image, Moon, Sun, Trash2, Wand2 } from 'lucide-react'
import { useState } from 'react'
import type { Look, Mode } from '../../../../../shared/look'
import { api } from '../../../../api'
import { useSave } from '../../../../api/save'
import { backdropUrl } from '../../../../look/look'
import { coloursFromPictures } from '../../../../look/picture-colours'
import { downloadTemplate } from '../../../../look/template'
import { UploadButton } from '../../../../pictures/images'
import { useSite } from '../../../../site'
import { Button, useToast } from '../../../../ui'
import type { LookProps } from '../LookParts'
import { BackdropOptions } from './BackdropOptions'
import type { PreviewProps } from './Preview'

/** A picture behind the public pages, and how much of it the page lets through. */
export function BackdropCard({ form, setForm, preview, onPreview }: LookProps & PreviewProps) {
  const { setSettings } = useSite()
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
  const toast = useToast()
  const [matching, setMatching] = useState(false)
  /** Light and dark colours taken from the pictures; they show at once and are kept when settings are saved. */
  const matchColours = async () => {
    setMatching(true)

    try {
      const url = (key: string) => backdropUrl(key)
      const found = await coloursFromPictures(
        url(look.backgroundImage || look.backgroundImageDark),
        url(look.backgroundImageDark || look.backgroundImage),
        form.accent,
      )

      setForm((f) => ({
        ...f,
        accent: found.accent,
        look: { ...f.look, colours: 'custom', light: found.light, dark: found.dark, accentDark: found.accentDark },
      }))

      toast('Colours set from the picture. Fine-tune them under Colours, or save them as a theme.')
    } catch {
      toast('That picture could not be read.', 'error')
    } finally {
      setMatching(false)
    }
  }

  const template = () => downloadTemplate(look).catch(() => toast('The template could not be made.', 'error'))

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
        <button type="button" className="text-link" onClick={template}>
          <Download style={{ width: 13, height: 13, verticalAlign: -2 }} /> Download the template
        </button>{' '}
        and paint over it: it is made for the column you picked below, and marks what stays visible on a computer and on
        a phone. A picture 2560 pixels wide or more looks sharp on large screens.
      </p>
      <div className="backdrop-slots">
        {slot('light')}
        {slot('dark')}
      </div>
      <p className="muted small">
        A bright picture rarely suits dark mode, so each mode can have its own. One picture alone is used for both.
      </p>
      {any && (
        <div className="row wrap" style={{ gap: 10 }}>
          <Button variant="secondary" size="sm" loading={matching} onClick={matchColours}>
            {!matching && <Wand2 />} Colours from the picture
          </Button>
          <span className="muted small">Light and dark colours picked to go with your pictures, kept readable.</span>
        </div>
      )}

      {any && <BackdropOptions look={look} setLook={setLook} preview={preview} onPreview={onPreview} />}
    </div>
  )
}
