import { useQuery } from '@tanstack/react-query'
import { Download, Languages, Trash2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { MAX_LANGUAGES } from '../../../../../shared/types'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { ask, Button, FormError, useToast } from '../../../../ui'
import { downloadLanguage, type LanguageFile, readLanguage, STARTS } from './languageFile'

/** Languages for your public pages beyond the ones built in: download the texts, translate them, upload them. */
export function LanguagesCard() {
  const toast = useToast()
  const { data: added = [] } = useQuery(queries.languages())
  const input = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState<LanguageFile | null>(null)
  const save = useSave({
    save: api.saveLanguage,
    stores: queries.languages(),
    refreshes: [queries.site()],
    showsOwnError: true,
    done: (_list, file) => `${file.name} saved`,
    onSaved: () => setDraft(null),
  })

  const remove = useSave({ save: api.removeLanguage, stores: queries.languages(), refreshes: [queries.site()] })
  const downloadAdded = async (code: string, name: string) => {
    const res = await fetch(`/api/public/languages/${encodeURIComponent(code)}`)
    if (res.ok) downloadLanguage({ name, code, texts: await res.json() }, `texts-${code}.json`)
  }

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <Languages /> Languages
        </h3>
      </div>
      <p className="muted small">
        Your public pages come in English and German. For another language, download the texts, translate the part after
        each colon (keep the words in {'{{ }}'} as they are), and upload the file. Anything left untranslated shows in
        English.
      </p>
      <div className="row wrap">
        {Object.entries(STARTS).map(([code, start]) => (
          <Button
            key={code}
            variant="secondary"
            size="sm"
            onClick={() => downloadLanguage({ name: '', code: '', texts: start.texts }, `texts-from-${code}.json`)}
          >
            <Download /> Texts in {start.name}
          </Button>
        ))}
        <Button size="sm" disabled={added.length >= MAX_LANGUAGES} onClick={() => input.current?.click()}>
          <Upload /> Upload a translation
        </Button>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          tabIndex={-1}
          onChange={async (e) => {
            const file = e.target.files?.[0]

            e.target.value = ''
            if (!file) return
            const read = await readLanguage(file)
            if (!read) return toast('That file could not be read. Upload the file you downloaded here.', 'error')
            save.reset()
            setDraft(read)
          }}
        />
      </div>

      {draft && (
        <form
          className="language-draft"
          onSubmit={(e) => {
            e.preventDefault()
            save.mutate({ code: draft.code.trim().toLowerCase(), name: draft.name.trim(), texts: draft.texts })
          }}
        >
          <label className="field">
            <span className="label">Name of the language</span>
            <input
              className="input"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="e.g. Français"
              maxLength={40}
              required
            />
          </label>
          <label className="field">
            <span className="label">Code</span>
            <input
              className="input"
              value={draft.code}
              onChange={(e) => setDraft({ ...draft, code: e.target.value })}
              placeholder="e.g. fr"
              maxLength={12}
              required
            />
          </label>
          <div className="row" style={{ alignSelf: 'end' }}>
            <Button type="submit" size="sm" loading={save.isPending}>
              Save
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setDraft(null)}>
              Cancel
            </Button>
          </div>
          <span className="muted small full">
            The code is how browsers name the language (fr, es, pt-br). Visitors whose browser is set to it see your
            pages in it straight away.
          </span>
          <div className="full">
            <FormError message={save.error?.message ?? null} />
          </div>
        </form>
      )}

      {added.map((language) => (
        <div key={language.code} className="line-item">
          <div className="grow">
            <strong>{language.name}</strong> <span className="muted small">{language.code}</span>
            <div className="muted small">
              {language.filled} of {language.total} texts translated
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={() => void downloadAdded(language.code, language.name)}>
            <Download /> Download
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remove ${language.name}`}
            onClick={async () => (await ask(`Remove ${language.name} from your site?`)) && remove.mutate(language.code)}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
    </div>
  )
}
