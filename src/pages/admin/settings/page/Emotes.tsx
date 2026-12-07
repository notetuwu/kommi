import { useQuery } from '@tanstack/react-query'
import { Smile } from 'lucide-react'
import { useState } from 'react'
import { MAX_EMOTE_SETS } from '../../../../../shared/types'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { Button, Field, FormError, Switch } from '../../../../ui'
import type { Toggle } from '../Cards'
import { EmoteSetRow } from './EmoteSet'

/** Connecting 7TV emote sets, so emote names typed into texts and messages show as pictures. */
export function EmotesCard({ suggest, toggle }: { suggest: boolean; toggle: Toggle }) {
  const { data: sets = [] } = useQuery(queries.emoteSets())
  const [link, setLink] = useState('')
  const connect = useSave({
    save: api.connectEmotes,
    stores: queries.emoteSets(),
    refreshes: [queries.emotes()],
    showsOwnError: true,
    done: 'Emote set added',
    onSaved: () => setLink(''),
  })

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <Smile /> 7TV emotes
        </h3>
      </div>
      <p className="muted small">
        Connect a 7TV emote set and its emotes show as pictures wherever their name is typed as a word of its own: in
        your tagline, your "about" text, descriptions, reviews, and the messages between you and your clients. Clients
        can use them too.
      </p>
      {sets.map((set) => (
        <EmoteSetRow key={set.id} set={set} />
      ))}
      {sets.length < MAX_EMOTE_SETS && (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            if (link.trim()) connect.mutate(link.trim())
          }}
        >
          <Field
            label={sets.length ? 'Add another emote set' : 'Link to your emote set'}
            hint="From 7tv.app: open an emote set (or your profile) and copy the address. With several sets, each can be used for a part of the year only, such as a Christmas set in December."
          >
            <span className="row">
              <input
                className="input"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://7tv.app/emote-sets/..."
                maxLength={200}
              />
              <Button type="submit" size="sm" loading={connect.isPending} disabled={!link.trim()}>
                Connect
              </Button>
            </span>
          </Field>
          <FormError message={connect.error?.message ?? null} />
        </form>
      )}
      <Switch
        checked={suggest}
        onChange={(value) =>
          toggle('emoteSuggest', value, value ? 'Emotes are suggested while typing' : 'No suggestions')
        }
        title="Suggest emotes while typing"
        description="Typing the start of an emote's name offers the matching emotes in a small list, for you and for your clients."
      />
      <p className="muted small">
        The pictures are fetched by your site and handed out from here, so your visitors' browsers never contact 7TV.
      </p>
    </div>
  )
}
