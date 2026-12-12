import { Search } from 'lucide-react'
import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react'
import type { SettingsTab } from '../SettingsTabs'
import { searchPlaces } from './match'
import type { Place } from './places'
import { revealCard } from './reveal'
import { useFocusKeys } from './useFocusKeys'

interface Props {
  tabs: SettingsTab[]
  /** The tab that is open. */
  current: string
  /** Opens a tab of the Settings page. */
  onOpen: (tab: string) => void
}

/** How long typing has to pause before the page follows it. */
const PAUSE = 220
/** From this width the field stays in view beside the settings, so the page can scroll while someone types. */
const BESIDE = '(min-width: 800px)'

/**
 * A field above the tabs that finds a setting by name or by a word for it. The page follows along while
 * typing: it opens the tab of the best match and shows its card. Enter, or picking a result, settles on it.
 */
export function SettingsSearch({ tabs, current, onOpen }: Props) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [focused, setFocused] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const stopLooking = useRef<() => void>(() => {})
  const listId = useId()

  useFocusKeys(field)
  useEffect(() => () => stopLooking.current(), [])

  const tabLabel = (key: string) => tabs.find((tab) => tab.key === key)?.label ?? key
  const results = searchPlaces(query, tabLabel)
  const open = focused && query.trim() !== ''

  const type = (text: string) => {
    setQuery(text)
    setActive(0)
  }

  /** Opens the tab a setting is on and shows its card. The page is only scrolled where the field stays in view. */
  const show = (place: Place, scroll: boolean) => {
    stopLooking.current()
    if (place.tab !== current) onOpen(place.tab)
    stopLooking.current = revealCard(place.card, scroll)
  }

  const go = (place: Place) => {
    show(place, true)
    setQuery('')
    field.current?.blur()
  }

  // While typing, and while moving through the results, the page follows the marked result.
  const marked = open ? results[active] : undefined
  const follow = useRef(() => {})

  follow.current = () => marked && show(marked, window.matchMedia(BESIDE).matches)
  const markedKey = marked ? `${marked.tab}/${marked.card}` : ''

  useEffect(() => {
    if (!markedKey) return

    const timer = window.setTimeout(() => follow.current(), PAUSE)

    return () => window.clearTimeout(timer)
  }, [markedKey])

  const onKey = (event: KeyboardEvent<HTMLElement>) => {
    const count = results.length

    if (event.key === 'ArrowDown' && count > 0) setActive((active + 1) % count)
    else if (event.key === 'ArrowUp' && count > 0) setActive((active - 1 + count) % count)
    else if (event.key === 'Enter' && results[active]) go(results[active])
    else if (event.key === 'Escape' && query) type('')
    else if (event.key === 'Escape') field.current?.blur()
    else return

    event.preventDefault()
  }

  return (
    <div className="settings-search">
      <Search />
      <input
        ref={field}
        className="input"
        type="search"
        value={query}
        onChange={(event) => type(event.target.value)}
        onKeyDown={onKey}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder="Search settings"
        aria-label="Search settings"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && results[active] ? `${listId}-${active}` : undefined}
        aria-autocomplete="list"
        autoComplete="off"
        enterKeyHint="go"
      />
      {open && (
        <div className="settings-search-results" id={listId} role="listbox" aria-label="Matching settings">
          {results.length === 0 && <p className="settings-search-none">No setting matches that.</p>}
          {results.map((place, index) => (
            // The cursor stays in the field, which answers the keys for the whole list.
            <div
              key={`${place.tab}-${place.card}-${place.name ?? ''}`}
              id={`${listId}-${index}`}
              role="option"
              tabIndex={-1}
              aria-selected={index === active}
              onMouseDown={(event) => event.preventDefault()}
              onMouseMove={() => setActive(index)}
              onClick={() => go(place)}
              onKeyDown={onKey}
            >
              <span className="settings-search-name">{place.name ?? place.card}</span>
              <span className="settings-search-where">{where(place, tabLabel(place.tab))}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** The tab, and the card when the result is one setting in it: "Your page › Your page". */
const where = (place: Place, tab: string) => (place.name ? `${tab} › ${place.card}` : tab)
