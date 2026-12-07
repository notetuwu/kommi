import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Save } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { api } from '../../api'
import { queries } from '../../api/queries'
import { useSave } from '../../api/save'
import { applyLook } from '../../look/look'
import { useSite } from '../../site'
import { Button } from '../../ui'
import AccountsCard from './Accounts'
import EmailsCard from './Emails'
import SpamCard from './Spam'
import { AvailabilityCard, EmailCard, type Flip, SessionsCard, type Toggle } from './settings/Cards'
import { ConnectionCards } from './settings/connections/Connections'
import { DataCard } from './settings/data/DataCard'
import { ImportCard } from './settings/data/Import'
import { AwayCard } from './settings/general/Away'
import { CalendarCard } from './settings/general/Calendar'
import { SlotsCard } from './settings/general/Slots'
import { WorkflowCard } from './settings/general/Workflow'
import { AppearanceCards } from './settings/look/Appearance'
import { BackdropCard } from './settings/look/Backdrop'
import { IconCard } from './settings/look/Icon'
import { LookPreview } from './settings/look/Preview'
import { ChangelogCards } from './settings/news/Changelog'
import { AddonsCard } from './settings/offers/Addons'
import { QuestionsCard } from './settings/offers/Questions'
import { TypesCard } from './settings/offers/Types'
import { WorkKindCard } from './settings/offers/WorkKind'
import { AboutLayoutCard } from './settings/page/AboutLayout'
import { BadgeCard } from './settings/page/Badge'
import { DemoCardSettings } from './settings/page/DemoCardSettings'
import { EmotesCard } from './settings/page/Emotes'
import { LanguagesCard } from './settings/page/Languages'
import { LicencesCard } from './settings/page/Licences'
import { PageForm } from './settings/page/PageForm'
import { SettingsTabs, useSettingsTab } from './settings/SettingsTabs'
import { SpamRulesCard } from './settings/spam/SpamRules'
import { StagesCard } from './settings/stages/StagesCard'
import { TABS } from './settings/tabs'
import { useSettingsForm } from './settings/useSettingsForm'
import TwoFactorCard from './TwoFactor'

export default function Settings() {
  const { site, setSettings, reload } = useSite()
  const [tab, setTab] = useSettingsTab(TABS)
  const { form: rhf, values: form, change: setForm, dirty } = useSettingsForm(site.settings)
  const cache = useQueryClient()
  const update = useQuery(queries.changelog()).data?.update
  const session = useQuery(queries.me()).data ?? null
  /** The live preview of the site beside the Appearance settings. */
  const [preview, setPreview] = useState(false)

  // Appearance changes show at once while editing; leaving without saving puts the saved look back.
  const saved = useRef(site.settings)

  saved.current = site.settings
  const { accent, look } = form

  useEffect(() => applyLook({ accent, look }), [accent, look])
  useEffect(() => () => applyLook(saved.current), [])

  const { mutate, isPending: saving } = useSave({
    save: api.saveSettings,
    done: 'Settings saved',
    // A new slot limit changes what the page says is free.
    refreshes: [queries.site()],
    onSaved: (next) => {
      setSettings(next)
      setForm(next)
    },
  })

  const save = () => mutate(form)

  const flip = useSave({
    save: ({ key, value }: Flip) => api.saveSettings({ ...site.settings, [key]: value }),
    done: (_settings, { message }) => message,
    refreshes: [queries.site()],
    onSaved: setSettings,
    onFailed: (_error, { key, value }) => setForm((f) => ({ ...f, [key]: !value })),
  })

  const toggle: Toggle = (key, value, message) => {
    setForm((f) => ({ ...f, [key]: value }))
    flip.mutate({ key, value, message })
  }

  return (
    <>
      <h1 className="admin-title" style={{ maxWidth: 1060, margin: '0 auto 22px' }}>
        Settings
      </h1>
      <div className="settings-layout">
        <SettingsTabs tabs={TABS} current={tab} onPick={setTab} news={update ? 'news' : undefined} />
        <div className="stack">
          {tab === 'general' && (
            <>
              <AvailabilityCard form={form} toggle={toggle} />
              <AwayCard />
              <SlotsCard form={form} setForm={setForm} />
              <WorkflowCard form={form} setForm={setForm} />
              <CalendarCard />
            </>
          )}
          {tab === 'offers' && (
            <>
              <TypesCard />
              <AddonsCard lateExtras={form.lateExtras} toggle={toggle} />
              <QuestionsCard form={form} setForm={setForm} />
              <StagesCard form={form} setForm={setForm} />
              <WorkKindCard
                onApplied={(next) => {
                  setSettings(next)
                  setForm(next)
                }}
              />
            </>
          )}
          {tab === 'page' && (
            <>
              <PageForm form={rhf} saving={saving} dirty={dirty} onSave={save} />
              <AboutLayoutCard form={form} setForm={setForm} />
              <DemoCardSettings form={form} setForm={setForm} />
              <LicencesCard />
              <EmotesCard suggest={form.emoteSuggest} toggle={toggle} />
              <LanguagesCard />
              <BadgeCard />
            </>
          )}
          {tab === 'appearance' && (
            <>
              <AppearanceCards form={form} setForm={setForm} preview={preview} onPreview={setPreview} />
              <BackdropCard form={form} setForm={setForm} preview={preview} onPreview={setPreview} />
              {preview && <LookPreview form={form} onClose={() => setPreview(false)} />}
              <IconCard form={form} setForm={setForm} />
            </>
          )}
          {tab === 'connections' && session && (
            <ConnectionCards
              isOwner={session.isOwner}
              onChange={() => {
                void cache.invalidateQueries(queries.me())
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
          {tab === 'spam' && <SpamRulesCard form={form} setForm={setForm} session={session} />}
          {tab === 'spam' && (
            <SpamCard
              session={session}
              confirmRequests={form.confirmRequests}
              onConfirmRequests={(v) =>
                toggle(
                  'confirmRequests',
                  v,
                  v ? 'Requests need confirming by email' : 'Requests arrive without confirmation',
                )
              }
            />
          )}
          {tab === 'accounts' && (
            <>
              <AccountsCard />
              <TwoFactorCard />
              <SessionsCard />
            </>
          )}
          {tab === 'data' && session && (
            <>
              <DataCard isOwner={session.isOwner} />
              <ImportCard />
            </>
          )}
          {tab === 'news' && <ChangelogCards />}

          {dirty && (
            <div className="card save-bar" role="status">
              <span className="grow">You have unsaved changes.</span>
              <Button variant="ghost" size="sm" onClick={() => setForm(site.settings)} disabled={saving}>
                Undo
              </Button>
              <Button size="sm" onClick={save} loading={saving}>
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
