import { Columns3, List, Search } from 'lucide-react'
import type { Commission } from '../../../../shared/types'
import { FILTERS, type Filter, type View } from './filters'

interface Props {
  query: string
  setQuery: (query: string) => void
  view: View
  /** Left out where there is no room for the board, and with it the switch. */
  changeView?: (view: View) => void
  filter: Filter
  setFilter: (filter: Filter) => void
  searched: Commission[]
}

/** Search, the list filters, and the switch between board and list. */
export function Toolbar({ query, setQuery, view, changeView, filter, setFilter, searched }: Props) {
  return (
    <div className="toolbar">
      <div className="search">
        <Search />
        <input
          className="input"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search client, title, type"
          aria-label="Search commissions"
        />
      </div>
      {view === 'list' && (
        <fieldset className="segmented" aria-label="Filter">
          {FILTERS.map((f) => (
            <button key={f.key} type="button" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>
              {f.label}
              <span className="count">{searched.filter(f.match).length}</span>
            </button>
          ))}
        </fieldset>
      )}
      {changeView && (
        <fieldset className="segmented" aria-label="View" style={{ marginLeft: 'auto' }}>
          <button type="button" aria-pressed={view === 'board'} onClick={() => changeView('board')}>
            <Columns3 />
            Board
          </button>
          <button type="button" aria-pressed={view === 'list'} onClick={() => changeView('list')}>
            <List />
            List
          </button>
        </fieldset>
      )}
    </div>
  )
}
