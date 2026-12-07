import { LogOut, Mail, ShieldCheck, Store } from 'lucide-react'
import { useNavigate } from 'react-router'
import type { SiteSettings } from '../../../../shared/types'
import { api } from '../../../api'
import { forgetAccount } from '../../../api/query'
import { useSave } from '../../../api/save'
import { ask, Button, Switch } from '../../../ui'

export interface Flip {
  key: 'open' | 'showQueue' | 'notifyClients' | 'confirmRequests' | 'lateExtras' | 'emoteSuggest'
  value: boolean
  /** The note shown once it is saved. */
  message: string
}

/** Saves one switch on its own, without touching unsaved text elsewhere on the page. */
export type Toggle = (key: Flip['key'], value: boolean, message: string) => void

export function AvailabilityCard({ form, toggle }: { form: SiteSettings; toggle: Toggle }) {
  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <Store /> Availability
        </h3>
      </div>
      <div className="stack">
        <Switch
          checked={form.open}
          onChange={(v) => toggle('open', v, v ? 'Commissions are open' : 'Commissions are closed')}
          title="Open for commissions"
          description="When off, the request form is hidden and the site says you are closed."
        />
        <Switch
          checked={form.showQueue}
          onChange={(v) => toggle('showQueue', v, v ? 'Queue is public' : 'Queue is hidden')}
          title="Show the queue on the home page"
          description="Visitors see the type and status of each active commission, with only the client's initial."
        />
      </div>
    </div>
  )
}

export function EmailCard({
  form,
  toggle,
  emailEnabled,
}: {
  form: SiteSettings
  toggle: Toggle
  emailEnabled: boolean | null
}) {
  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <Mail /> Email notifications
        </h3>
        {emailEnabled !== null && (
          <span className={`badge ${emailEnabled ? 'p-paid' : 'p-none'}`}>
            {emailEnabled ? 'Connected' : 'Not set up'}
          </span>
        )}
      </div>
      {emailEnabled === false ? (
        <p className="muted small">
          Email is not connected yet, so nothing is sent. Connect it under Connections above, and you get an email for
          every new request and review.
        </p>
      ) : (
        <div className="stack">
          <p className="muted small">You get an email for every new request and every new review.</p>
          <Switch
            checked={form.notifyClients}
            onChange={(v) => toggle('notifyClients', v, v ? 'Clients will get emails' : 'Client emails are off')}
            title="Email clients about their commission"
            description="When you change the status or post an update, clients who gave an email address get a message with their tracking link."
          />
        </div>
      )}
    </div>
  )
}

export function SessionsCard() {
  const navigate = useNavigate()
  const leave = () => {
    navigate('/admin/login')
    forgetAccount()
  }

  const logoutAll = useSave({ save: api.logoutAll, showsOwnError: true, onSaved: leave, onFailed: leave })
  const askLogout = async () => {
    if (await ask('Log out on every device, including this one?', 'Log out')) logoutAll.mutate()
  }

  return (
    <div className="card pad row between wrap">
      <div>
        <h3 className="row" style={{ gap: 8 }}>
          <ShieldCheck style={{ width: 17, height: 17, color: 'var(--muted)' }} /> Sessions
        </h3>
        <p className="muted small" style={{ marginTop: 4 }}>
          Lost a phone or used a shared computer? This signs your account out on every device.
        </p>
      </div>
      <Button variant="secondary" size="sm" onClick={askLogout}>
        <LogOut />
        Log out everywhere
      </Button>
    </div>
  )
}
