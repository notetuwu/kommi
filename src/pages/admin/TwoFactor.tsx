import { KeyRound, ShieldCheck, ShieldOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../../api'
import { Button, useToast } from '../../ui'
import { Disable, Setup } from './twofactor/Dialogs'

/** Settings card for switching two-step login (authenticator app codes) on and off. */
export default function TwoFactorCard() {
  const toast = useToast()
  const [enabled, setEnabled] = useState<boolean | null>(null)
  const [dialog, setDialog] = useState<'setup' | 'disable' | null>(null)

  useEffect(() => {
    api
      .me()
      .then((session) => setEnabled(session.twoFactor))
      .catch(() => setEnabled(false))
  }, [])

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <KeyRound /> Two-step login
        </h3>
        {enabled !== null && <span className={`badge ${enabled ? 'p-paid' : 'p-none'}`}>{enabled ? 'On' : 'Off'}</span>}
      </div>
      <div className="row between wrap">
        <p className="muted small" style={{ maxWidth: '34rem' }}>
          {enabled
            ? 'Logging in needs your password and a 6-digit code from your authenticator app.'
            : 'Ask for a 6-digit code from an authenticator app as well as the password. Even a stolen password is then not enough to get in.'}
        </p>
        {enabled ? (
          <Button variant="secondary" size="sm" onClick={() => setDialog('disable')}>
            <ShieldOff />
            Turn off
          </Button>
        ) : (
          <Button size="sm" disabled={enabled === null} onClick={() => setDialog('setup')}>
            <ShieldCheck />
            Turn on
          </Button>
        )}
      </div>

      {dialog === 'setup' && (
        <Setup
          onClose={() => setDialog(null)}
          onEnabled={() => {
            setEnabled(true)
            toast('Two-step login is on')
          }}
        />
      )}
      {dialog === 'disable' && (
        <Disable
          onClose={() => setDialog(null)}
          onDisabled={() => {
            setEnabled(false)
            setDialog(null)
            toast('Two-step login is off')
          }}
        />
      )}
    </div>
  )
}
