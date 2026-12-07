import { RefreshCw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { EmoteSet } from '../../../../../shared/types'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { emoteUrl } from '../../../../chat/emotes'
import { timeAgo } from '../../../../lib'
import { Button, Switch } from '../../../../ui'

/** How many emotes of a set are shown before "and more" is pressed. */
const FIRST = 60
const YEAR = new Date().getFullYear()
/** A date box shows a whole date; only its month and day are kept, since the season comes round every year. */
const asDate = (day: string) => (day ? `${YEAR}-${day}` : '')

/** One connected emote set: its emotes, the part of the year it is used in, and the buttons to refresh or remove it. */
export function EmoteSetRow({ set }: { set: EmoteSet }) {
  const [all, setAll] = useState(false)
  const stores = queries.emoteSets()
  const refreshes = [queries.emotes()]
  const refresh = useSave({ save: () => api.connectEmotes(set.id), stores, refreshes, done: 'Emotes fetched again' })
  const remove = useSave({ save: () => api.removeEmotes(set.id), stores, refreshes, done: 'Emote set removed' })
  const season = useSave({
    save: (dates: { from: string; to: string }) => api.setEmoteSeason({ setId: set.id, ...dates }),
    stores,
    refreshes,
  })

  const names = Object.keys(set.emotes)
  const seasonal = !!(set.from || set.to)

  return (
    <div className="emote-set">
      <div className="row wrap">
        <div className="grow">
          <strong>{set.name}</strong>{' '}
          <span className={`badge ${set.active ? 'p-paid' : 'p-partial'}`}>
            {set.active ? 'In use' : 'Out of season'}
          </span>
          <div className="muted small">
            {set.count} {set.count === 1 ? 'emote' : 'emotes'} · fetched {timeAgo(set.fetchedAt)}
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          loading={refresh.isPending}
          title="Fetch the set again, after adding or removing emotes on 7TV"
          onClick={() => refresh.mutate()}
        >
          {!refresh.isPending && <RefreshCw />} Refresh
        </Button>
        <Button variant="ghost" size="sm" disabled={remove.isPending} onClick={() => remove.mutate()}>
          <Trash2 /> Remove
        </Button>
      </div>
      <Switch
        checked={seasonal}
        onChange={(on) => season.mutate(on ? { from: '12-01', to: '12-31' } : { from: '', to: '' })}
        title="Only for part of the year"
        description="For seasonal sets. Comes round every year; where two sets have an emote of the same name, the seasonal one wins."
      />
      {seasonal && (
        <div className="row wrap" style={{ gap: 12 }}>
          <label className="row">
            <span className="muted small">From</span>
            <input
              className="input"
              type="date"
              value={asDate(set.from)}
              onChange={(e) => e.target.value && season.mutate({ from: e.target.value.slice(5), to: set.to })}
            />
          </label>
          <label className="row">
            <span className="muted small">until</span>
            <input
              className="input"
              type="date"
              value={asDate(set.to)}
              onChange={(e) => e.target.value && season.mutate({ from: set.from, to: e.target.value.slice(5) })}
            />
          </label>
          <span className="muted small">The year does not matter.</span>
        </div>
      )}
      {names.length > 0 && (
        <div className={`emote-list ${all ? 'all' : ''}`}>
          {(all ? names : names.slice(0, FIRST)).map((name) => (
            <span key={name} title={name}>
              <img className="emote" src={emoteUrl(set.emotes[name])} alt="" loading="lazy" /> {name}
            </span>
          ))}
          {names.length > FIRST && (
            <button type="button" className="link-button" onClick={() => setAll(!all)}>
              {all ? 'Show fewer' : `and ${names.length - FIRST} more`}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
