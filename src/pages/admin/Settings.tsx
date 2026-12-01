import { useEffect, useState } from 'react'
import type { AdminSession, SiteSettings } from '../../../shared/types'
import { api } from '../../api'
import { useSite } from '../../site'
import { useToast } from '../../ui'
import AccountsCard from './Accounts'
import EmailsCard from './Emails'
import { AvailabilityCard, EmailCard, SessionsCard, type Toggle } from './settings/Cards'
import { ConnectionCards } from './settings/Connections'
import { PageForm } from './settings/PageForm'
import { TypesCard } from './settings/Types'
import SpamCard from './Spam'
import TwoFactorCard from './TwoFactor'

export default function Settings() {
  const { site, setSettings, reload } = useSite()
  const toast = useToast()
  const [form, setForm] = useState<SiteSettings>(site.settings)
  const [saving, setSaving] = useState(false)
  const [session, setSession] = useState<AdminSession | null>(null)

  const loadSession = () =>
    void api
      .me()
      .then(setSession)
      .catch(() => {})
  useEffect(loadSession, [])

  const dirty = JSON.stringify(form) !== JSON.stringify(site.settings)

  const save = async () => {
    setSaving(true)
    try {
      const saved = await api.saveSettings(form)
      setSettings(saved)
      setForm(saved)
      toast('Settings saved')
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
    } catch (err) {
      setForm((f) => ({ ...f, [key]: !value }))
      toast((err as Error).message, 'error')
    }
  }

  return (
    <div style={{ maxWidth: 820, margin: '0 auto' }} className="stack">
      <h1 className="admin-title">Settings</h1>
      <AvailabilityCard form={form} toggle={toggle} />
      <TypesCard />
      <PageForm form={form} setForm={setForm} saving={saving} dirty={dirty} onSave={() => void save()} />

      <h2 className="settings-section">Connections</h2>
      {session && (
        <ConnectionCards
          isOwner={session.isOwner}
          onChange={() => {
            loadSession()
            void reload()
          }}
        />
      )}

      <h2 className="settings-section">Emails and spam</h2>
      <EmailCard form={form} toggle={toggle} emailEnabled={session ? session.emailEnabled : null} />
      <EmailsCard session={session} />
      <SpamCard
        session={session}
        confirmRequests={form.confirmRequests}
        onConfirmRequests={(v) => void toggle('confirmRequests', v, v ? 'Requests need confirming by email' : 'Requests arrive without confirmation')}
      />

      <h2 className="settings-section">Accounts and security</h2>
      <AccountsCard />
      <TwoFactorCard />
      <SessionsCard />
    </div>
  )
}
