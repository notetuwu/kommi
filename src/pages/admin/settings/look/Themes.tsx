import { useQuery } from '@tanstack/react-query'
import { BookmarkPlus, X } from 'lucide-react'
import { useState } from 'react'
import { MAX_THEMES, type Theme } from '../../../../../shared/types'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { PRESETS } from '../../../../look/options'
import { ask, Button, Field, FormError, Modal } from '../../../../ui'
import { type LookProps, LookTile } from '../LookParts'

const coloursOf = ({ accent, look }: Pick<Theme, 'accent' | 'look'>) =>
  JSON.stringify([
    accent.toLowerCase(),
    look.colours,
    ...(look.colours === 'custom' ? [look.light, look.dark, look.accentDark] : []),
  ])

/** The ready-made looks and the artist's own saved themes, as tiles to pick from. */
export function Themes({ form, setForm }: LookProps) {
  const { data: saved = [] } = useQuery(queries.themes())
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState('')
  const store = useSave({
    save: api.saveThemes,
    stores: queries.themes(),
    showsOwnError: true,
    done: (_themes, sent) => (sent.length > saved.length ? 'Theme saved' : 'Theme deleted'),
  })

  const current = coloursOf(form)
  const pick = (theme: Theme) => setForm((f) => ({ ...f, accent: theme.accent, look: { ...f.look, ...theme.look } }))
  const { colours, light, dark, accentDark } = form.look

  const clash = [...PRESETS, ...saved].some((theme) => theme.name.toLowerCase() === name.trim().toLowerCase())
  const problem = clash ? 'There is already a theme with that name.' : (store.error?.message ?? null)
  const save = () =>
    store.mutate([...saved, { name: name.trim(), accent: form.accent, look: { colours, light, dark, accentDark } }], {
      onSuccess: () => setNaming(false),
    })

  return (
    <div>
      <div className="row between wrap" style={{ gap: 8 }}>
        <span className="label">Start from a ready-made look, or one of your own</span>
        <Button
          variant="secondary"
          size="sm"
          disabled={saved.length >= MAX_THEMES}
          title={saved.length >= MAX_THEMES ? `There can be up to ${MAX_THEMES} saved themes` : undefined}
          onClick={() => {
            setName('')
            store.reset()
            setNaming(true)
          }}
        >
          <BookmarkPlus /> Save as theme
        </Button>
      </div>
      <div className="look-tiles" style={{ marginTop: 8 }}>
        {PRESETS.map((preset) => (
          <LookTile
            key={preset.name}
            preset={preset}
            picked={coloursOf(preset) === current}
            onPick={() => pick(preset)}
          />
        ))}
        {saved.map((theme) => (
          <div key={theme.name} className="look-own">
            <LookTile preset={theme} picked={coloursOf(theme) === current} onPick={() => pick(theme)} />
            <button
              type="button"
              className="look-remove"
              aria-label={`Delete the theme ${theme.name}`}
              title="Delete this saved theme"
              onClick={async () => {
                if (await ask(`Delete your saved theme "${theme.name}"? The site keeps the colours it has now.`))
                  store.mutate(saved.filter((other) => other !== theme))
              }}
            >
              <X />
            </button>
          </div>
        ))}
      </div>
      <p className="muted small" style={{ marginTop: 8 }}>
        Every look comes with light and dark colours. Pick one, then change anything you like below. "Save as theme"
        keeps the colours you have now under a name, so you can try others and come back.
      </p>

      {naming && (
        <Modal title="Save these colours as a theme" onClose={() => setNaming(false)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              if (name.trim() && !clash) save()
            }}
          >
            <Field label="Name" hint="The colours of light and dark mode are kept, as they are right now.">
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={30}
                autoFocus
                required
                placeholder="e.g. Spring"
              />
            </Field>
            <FormError message={name.trim() ? problem : null} />
            <div className="modal-actions" style={{ marginTop: 4 }}>
              <Button variant="ghost" onClick={() => setNaming(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={store.isPending} disabled={!name.trim() || clash}>
                Save theme
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
