import type { ReactNode } from 'react'
import type { GalleryTab } from '../../shared/types'

interface Props {
  tabs: GalleryTab[]
  /** The picked tab, or null for everything. */
  value: number | null
  onPick: (tab: number | null) => void
  /** The first chip, which shows everything. */
  allLabel: string
  /** What the row is, for screen readers. */
  label: string
  /** More buttons at the end of the row, such as one to add a tab. */
  children?: ReactNode
}

/** The tabs of the gallery as one row of chips. On a narrow screen the row scrolls sideways. */
export function TabChips({ tabs, value, onPick, allLabel, label, children }: Props) {
  return (
    <fieldset className="tab-chips" aria-label={label}>
      <button type="button" aria-pressed={value === null} onClick={() => onPick(null)}>
        {allLabel}
      </button>
      {tabs.map((tab) => (
        <button key={tab.id} type="button" aria-pressed={value === tab.id} onClick={() => onPick(tab.id)}>
          {tab.name}
        </button>
      ))}
      {children}
    </fieldset>
  )
}
