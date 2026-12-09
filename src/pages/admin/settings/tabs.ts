import {
  Brush,
  HardDriveDownload,
  History,
  Mail,
  Package,
  Plug,
  ShieldAlert,
  Stamp,
  Store,
  UserRound,
  Users,
} from 'lucide-react'
import type { SettingsTab } from './SettingsTabs'

/** The tabs of the Settings page, in order. */
export const TABS: SettingsTab[] = [
  { key: 'general', label: 'General', icon: Store },
  { key: 'offers', label: 'What you offer', icon: Package },
  { key: 'page', label: 'Your page', icon: UserRound },
  { key: 'appearance', label: 'Appearance', icon: Brush },
  { key: 'loyalty', label: 'Loyalty card', icon: Stamp },
  { key: 'connections', label: 'Connections', icon: Plug },
  { key: 'emails', label: 'Emails', icon: Mail },
  { key: 'spam', label: 'Spam protection', icon: ShieldAlert },
  { key: 'accounts', label: 'Accounts', icon: Users },
  { key: 'data', label: 'Your data', icon: HardDriveDownload },
  { key: 'news', label: "What's new", icon: History },
]
