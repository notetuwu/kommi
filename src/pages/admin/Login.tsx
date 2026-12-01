import { ArrowLeft, KeyRound, Lock } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { api, ApiError } from '../../api'
import { Button, Field, FormError } from '../../ui'

export default function Login() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  /** The password was accepted and the server now wants the authenticator code. */
  const [needCode, setNeedCode] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await api.login(username, password, needCode ? code : undefined)
      navigate('/admin', { replace: true })
    } catch (err) {
      const failure = err as ApiError
      if (failure.needCode) {
        // The first time this is just the prompt for the code, not a mistake.
        if (needCode) setError(failure.message)
        setNeedCode(true)
        setCode('')
      } else {
        setError(failure.message)
        setNeedCode(false)
        setPassword('')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-wrap">
      <div>
        <form className="card login-card stack" onSubmit={submit}>
          <div className="step-num" style={{ marginBottom: 0 }}>
            {needCode ? <KeyRound /> : <Lock />}
          </div>
          <div>
            <h1 style={{ fontSize: '1.7rem' }}>{needCode ? 'Enter your code' : 'Artist login'}</h1>
            <p className="muted small" style={{ marginTop: 4 }}>
              {needCode
                ? 'Open your authenticator app and type the 6-digit code. Lost your phone? Use a recovery code.'
                : 'This area is just for managing commissions.'}
            </p>
          </div>
          {needCode ? (
            <Field label="Code">
              <input
                key="code"
                className="input"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={12}
                autoFocus
                required
                style={{ fontSize: '1.2rem', letterSpacing: '0.2em', textAlign: 'center' }}
              />
            </Field>
          ) : (
            <>
            <Field label="Username">
              <input
                key="username"
                className="input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
                required
              />
            </Field>
            <Field label="Password">
              <input
                key="password"
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </Field>
            </>
          )}
          <FormError message={error} />
          <Button type="submit" block loading={busy}>
            {needCode ? 'Verify' : 'Log in'}
          </Button>
        </form>
        <Link to="/" className="back-link" style={{ marginTop: 18, justifyContent: 'center', width: '100%' }}>
          <ArrowLeft /> Back to the site
        </Link>
      </div>
    </div>
  )
}
