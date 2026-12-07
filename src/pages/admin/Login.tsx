import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, KeyRound, Lock } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { loginSchema } from '../../../shared/schemas/account'
import { ApiError, api } from '../../api'
import { forgetAccount } from '../../api/query'
import { useSave } from '../../api/save'
import { firstError } from '../../forms'
import { Button, Field, FormError } from '../../ui'

export default function Login() {
  const navigate = useNavigate()
  /** The password was accepted and the server now wants the authenticator code. */
  const [needCode, setNeedCode] = useState(false)
  const form = useForm({ resolver: zodResolver(loginSchema), defaultValues: { username: '', password: '', code: '' } })
  const login = useSave({
    showsOwnError: true,
    save: api.login,
    onSaved: () => {
      forgetAccount()
      navigate('/admin', { replace: true })
    },
    onFailed: (err) => {
      const asksForCode = err instanceof ApiError && err.needCode

      form.setValue('code', '')
      if (!asksForCode) form.setValue('password', '')
      // The first time this is just the prompt for the code, not a mistake.
      if (!asksForCode || needCode) form.setError('root', { message: err.message })
      setNeedCode(asksForCode)
    },
  })

  return (
    <div className="login-wrap">
      <div>
        <form className="card login-card stack" onSubmit={form.handleSubmit((values) => login.mutate(values))}>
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
                {...form.register('code')}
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
                  {...form.register('username')}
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
                  {...form.register('password')}
                  autoComplete="current-password"
                  required
                />
              </Field>
            </>
          )}
          <FormError message={firstError(form.formState.errors)} />
          <Button type="submit" block loading={login.isPending}>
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
