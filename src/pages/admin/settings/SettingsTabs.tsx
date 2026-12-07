import type { LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'

export interface SettingsTab {
  key: string
  label: string
  icon: LucideIcon
}

const fromAddress = (tabs: SettingsTab[]) => {
  const key = window.location.hash.slice(1)
  return tabs.some((tab) => tab.key === key) ? key : tabs[0].key
}

/** The open tab, kept in the address (#emails) so a reload or a shared link lands on the same one. */
export function useSettingsTab(tabs: SettingsTab[]): [string, (key: string) => void] {
  const [tab, setTab] = useState(() => fromAddress(tabs))

  useEffect(() => {
    const onChange = () => setTab(fromAddress(tabs))
    window.addEventListener('hashchange', onChange)

    return () => window.removeEventListener('hashchange', onChange)
  }, [tabs])

  const open = (key: string) => {
    window.history.replaceState(null, '', `#${key}`)
    setTab(key)
    window.scrollTo({ top: 0 })
  }

  return [tab, open]
}

/** The list of settings groups down the left side (a row across the top on a phone). */
export function SettingsTabs({
  tabs,
  current,
  onPick,
  news,
}: {
  tabs: SettingsTab[]
  current: string
  onPick: (key: string) => void
  /** The tab to mark with a dot. */
  news?: string
}) {
  return (
    <nav className="settings-tabs" aria-label="Settings sections">
      {tabs.map(({ key, label, icon: Icon }) => (
        <button key={key} type="button" aria-current={current === key ? 'page' : undefined} onClick={() => onPick(key)}>
          <Icon />
          {label}
          {news === key && <span className="news-dot" role="img" aria-label="Update available" />}
        </button>
      ))}
    </nav>
  )
}
