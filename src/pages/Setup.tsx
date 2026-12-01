import { ArrowRight, KeyRound, Sparkles } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useParams } from 'react-router'
import { api } from '../api'
import { useSite } from '../site'
import { Button, Field, FormError } from '../ui'
import { AccountStep, PageStep, type SetupForm } from './setup/Steps'

type Step = 'code' | 'account' | 'page'

/** The first thing a new site shows: whoever holds the setup code creates the owner account. */
export default function Setup() {
  const { site } = useSite()
  const linkCode = useParams().code ?? ''
  const [step, setStep] = useState<Step>('code')
  const [code, setCode] = useState(linkCode)
  const [form, setForm] = useState<SetupForm>({ username: '', password: '', repeat: '', artistName: '', tagline: '', currency: site.settings.currency, accent: site.settings.accent })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const checkCode = async (value: string) => {
    setBusy(true)
    setError(null)
    try {
      await api.setupCheck(value)
      setStep('account')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  // Arriving through the link from the installer: the code is already there.
  useEffect(() => {
    if (linkCode) void checkCode(linkCode)
  }, [linkCode]) // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (step === 'code') return void checkCode(code)
    if (step === 'account') {
      if (form.password.length < 12) return setError('Use at least 12 characters for the password. A few random words work well.')
      if (form.password !== form.repeat) return setError('The two passwords do not match.')
      return setStep('page')
    }
    setBusy(true)
    try {
      const { repeat: _repeat, ...account } = form
      await api.setup({ code, ...account })
      // A full page load, so everything starts fresh with the new owner logged in.
      window.location.assign('/admin')
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  const number = { code: 1, account: 2, page: 3 }[step]
  return (
    <div className="login-wrap">
      <form className="card login-card stack" style={{ width: 'min(480px, 100%)' }} onSubmit={submit}>
        <div className="row between">
          <div className="step-num" style={{ marginBottom: 0 }}>
            {step === 'code' ? <KeyRound /> : <Sparkles />}
          </div>
          <span className="muted small">Step {number} of 3</span>
        </div>
        {step === 'code' && (
          <>
            <div>
              <h1 style={{ fontSize: '1.7rem' }}>Welcome! Let's set up your site</h1>
              <p className="muted small" style={{ marginTop: 4 }}>
                To prove this site is yours, enter the setup code. The installer showed it at the end, as part of a link.
                On a hosting service, it is in the app's log, in a line starting with "[setup]".
              </p>
            </div>
            <Field label="Setup code">
              <input className="input" value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="none" spellCheck={false} autoFocus required />
            </Field>
          </>
        )}
        {step === 'account' && <AccountStep form={form} setForm={setForm} />}
        {step === 'page' && <PageStep form={form} setForm={setForm} />}
        <FormError message={error} />
        <div className="row between">
          {step === 'page' ? (
            <Button variant="ghost" onClick={() => setStep('account')}>
              Back
            </Button>
          ) : (
            <span />
          )}
          <Button type="submit" loading={busy}>
            {step === 'page' ? 'Finish and open my dashboard' : 'Continue'}
            {!busy && <ArrowRight />}
          </Button>
        </div>
      </form>
    </div>
  )
}
