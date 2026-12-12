import { Trash2, Type, Upload } from 'lucide-react'
import { useEffect } from 'react'
import { FONTS, fontFamily, type Look, MAX_FONTS, ownFontId } from '../../../../../shared/look'
import { api } from '../../../../api'
import { useSave } from '../../../../api/save'
import { registerFonts } from '../../../../look/fonts'
import { useSite } from '../../../../site'
import { ask, Button } from '../../../../ui'
import type { LookProps } from '../LookParts'

const ACCEPT = '.ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2'

/** The fonts of headings and of text: the ones that come with the site, and font files of the artist's own. */
export function FontsCard({ form, setForm }: LookProps) {
  const { setSettings } = useSite()
  const look = form.look
  const setLook = (change: Partial<Look>) => setForm((f) => ({ ...f, look: { ...f.look, ...change } }))
  const choices = [
    ...FONTS.map((font) => ({ id: font.id as string, name: font.name })),
    ...look.fonts.map((font) => ({ id: ownFontId(font.key), name: font.name })),
  ]

  useEffect(() => registerFonts(look.fonts), [look.fonts])

  /** A font file is stored the moment it is chosen; which font is used where is saved with everything else. */
  const keep = ({ look: stored }: { look: Look }) => {
    const { fonts } = stored
    const still = (id: string, standard: string) => (fontFamily(id, fonts) ? id : standard)

    setSettings((current) => ({ ...current, look: { ...current.look, fonts } }))
    setForm((f) => ({
      ...f,
      look: { ...f.look, fonts, headings: still(f.look.headings, 'serif'), text: still(f.look.text, 'sans') },
    }))
  }

  const upload = useSave({ save: api.uploadFont, done: 'Font added', onSaved: keep })
  const remove = useSave({ save: api.removeFont, done: 'Font removed', onSaved: keep })
  const busy = upload.isPending || remove.isPending
  const full = look.fonts.length >= MAX_FONTS

  const tiles = (label: string, picked: string, onPick: (id: string) => void) => (
    <div>
      <span className="label">{label}</span>
      <fieldset className="font-tiles" aria-label={label}>
        {choices.map((font) => (
          <button
            key={font.id}
            type="button"
            className="font-tile"
            aria-pressed={picked === font.id}
            style={{ fontFamily: fontFamily(font.id, look.fonts) ?? undefined }}
            onClick={() => onPick(font.id)}
          >
            {font.name}
          </button>
        ))}
      </fieldset>
    </div>
  )

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <Type /> Fonts
        </h3>
        <label className="btn secondary sm" style={{ cursor: 'pointer', opacity: busy || full ? 0.6 : 1 }}>
          <Upload />
          {upload.isPending ? 'Uploading...' : 'Upload a font'}
          <input
            type="file"
            accept={ACCEPT}
            disabled={busy || full}
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) upload.mutate(file)
            }}
          />
        </label>
      </div>
      {tiles('Headings', look.headings, (headings) => setLook({ headings }))}
      {tiles('Text', look.text, (text) => setLook({ text }))}
      <p className="muted small">
        Your own fonts can be TTF, OTF, WOFF or WOFF2 files of up to 10 MB, for example downloaded from a site like
        DaFont. Up to {MAX_FONTS} fit. Check that a font's licence allows using it on a website. A font with fancy
        letters suits headings; for text, pick one that stays easy to read when small.
      </p>
      {look.fonts.length > 0 && (
        <ul className="own-fonts">
          {look.fonts.map((font) => (
            <li key={font.key}>
              <span className="grow clamp1" style={{ fontFamily: fontFamily(ownFontId(font.key), look.fonts) ?? '' }}>
                {font.name}
              </span>
              <span className="muted small">{font.format.toUpperCase()}</span>
              <Button
                variant="ghost"
                size="icon"
                disabled={busy}
                aria-label={`Remove ${font.name}`}
                onClick={async () => (await ask(`Remove the font "${font.name}"?`)) && remove.mutate(font.key)}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
