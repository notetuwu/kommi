import { Brush, HardDriveDownload, Mail, Plug, Save, ShieldAlert, Store, UserRound, Users } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { AdminSession, SiteSettings } from '../../../shared/types'
import { api } from '../../api'
import { applyLook } from '../../look'
import { useSite } from '../../site'
import { Button, useToast } from '../../ui'
import AccountsCard from './Accounts'
import EmailsCard from './Emails'
import { AddonsCard } from './settings/Addons'
import { AppearanceCards } from './settings/Appearance'
import { BackdropCard } from './settings/Backdrop'
import { IconCard } from './settings/Icon'
import { BadgeCard } from './settings/Badge'
import { SlotsCard } from './settings/Slots'
import { WorkflowCard } from './settings/Workflow'
import { AvailabilityCard, EmailCard, SessionsCard, type Toggle } from './settings/Cards'
import { ConnectionCards } from './settings/Connections'
import { DataCard } from './settings/DataCard'
import { PageForm } from './settings/PageForm'
import { TypesCard } from './settings/Types'
import { SettingsTabs, useSettingsTab, type SettingsTab } from './SettingsTabs'
import SpamCard from './Spam'
import TwoFactorCard from './TwoFactor'

const TABS: SettingsTab[] = [
  { key: 'general', label: 'General', icon: Store },
  { key: 'page', label: 'Your page', icon: UserRound },
  { key: 'appearance', label: 'Appearance', icon: Brush },
  { key: 'connections', label: 'Connections', icon: Plug },
  { key: 'emails', label: 'Emails', icon: Mail },
  { key: 'spam', label: 'Spam protection', icon: ShieldAlert },
  { key: 'accounts', label: 'Accounts', icon: Users },
  { key: 'data', label: 'Your data', icon: HardDriveDownload },
]

export default function Settings() {
  const { site, setSettings, reload } = useSite()
  const toast = useToast()
  const [tab, setTab] = useSettingsTab(TABS)
  const [form, setForm] = useState<SiteSettings>(site.settings)
  const [saving, setSaving] = useState(false)
  const [session, setSession] = useState<AdminSession | null>(null)

  const loadSession = () =>
    void api
      .me()
      .then(setSession)
      .catch(() => {})
  useEffect(loadSession, [])

  // Appearance changes show at once while editing; leaving without saving puts the saved look back.
  const saved = useRef(site.settings)
  saved.current = site.settings
  useEffect(() => applyLook(form), [form.accent, form.look]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => applyLook(saved.current), [])

  const dirty = JSON.stringify(form) !== JSON.stringify(site.settings)

  const save = async () => {
    setSaving(true)
    try {
      const next = await api.saveSettings(form)
      setSettings(next)
      setForm(next)
      toast('Settings saved')
      // A new slot limit changes what the page says is free.
      void reload()
    } catch (err) {
      toast((err as Error).message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const toggle: Toggle = async (key, value, message) => {
    setForm((f) => ({ ...f, [key]: value }))
    try {
      setSettings(await api.saveSettings({ ...site.settings, [key]: value }))
      toast(message)
      void reload()
    } catch (err) {
      setForm((f) => ({ ...f, [key]: !value }))
      toast((err as Error).message, 'error')
    }
  }

  return (
    <>
      <h1 className="admin-title" style={{ maxWidth: 1060, margin: '0 auto 22px' }}>
        Settings
      </h1>
      <div className="settings-layout">
        <SettingsTabs tabs={TABS} current={tab} onPick={setTab} />
        <div className="stack">
          {tab === 'general' && (
            <>
              <AvailabilityCard form={form} toggle={toggle} />
              <SlotsCard form={form} setForm={setForm} />
              <TypesCard />
              <AddonsCard />
              <WorkflowCard form={form} setForm={setForm} />
            </>
          )}
          {tab === 'page' && (
            <>
              <PageForm form={form} setForm={setForm} saving={saving} dirty={dirty} onSave={() => void save()} />
              <BadgeCard />
            </>
          )}
          {tab === 'appearance' && (
            <>
              <AppearanceCards form={form} setForm={setForm} />
              <BackdropCard form={form} setForm={setForm} />
              <IconCard form={form} setForm={setForm} />
            </>
          )}
          {tab === 'connections' && session && (
            <ConnectionCards
              isOwner={session.isOwner}
              onChange={() => {
                loadSession()
                void reload()
              }}
            />
          )}
          {tab === 'emails' && (
            <>
              <EmailCard form={form} toggle={toggle} emailEnabled={session ? session.emailEnabled : null} />
              <EmailsCard session={session} />
            </>
          )}
          {tab === 'spam' && (
            <SpamCard
              session={session}
              confirmRequests={form.confirmRequests}
              onConfirmRequests={(v) => void toggle('confirmRequests', v, v ? 'Requests need confirming by email' : 'Requests arrive without confirmation')}
            />
          )}
          {tab === 'accounts' && (
            <>
              <AccountsCard />
              <TwoFactorCard />
              <SessionsCard />
            </>
          )}
          {tab === 'data' && session && <DataCard isOwner={session.isOwner} />}

          {dirty && (
            <div className="card save-bar" role="status">
              <span className="grow">You have unsaved changes.</span>
              <Button variant="ghost" size="sm" onClick={() => setForm(site.settings)} disabled={saving}>
                Undo
              </Button>
              <Button size="sm" onClick={() => void save()} loading={saving}>
                {!saving && <Save />}
                Save changes
              </Button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
