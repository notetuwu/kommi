import { Check, KeyRound, Link2Off } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { api } from '../../api'
import { Button, Empty, Field, FormError, Loader } from '../../ui'

/** Where an invited person chooses the password for their new account. */
export default function Invite() {
  const { token = '' } = useParams()
  const [username, setUsername] = useState<string | null>(null)
  const [invalid, setInvalid] = useState<string | null>(null)
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  useEffect(() => {
    api
      .invite(token)
      .then((invite) => setUsername(invite.username))
      .catch((err: Error) => setInvalid(err.message))
  }, [token])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (password !== repeat) return setError('The two passwords do not match.')
    setBusy(true)
    setError(null)
    try {
      await api.acceptInvite(token, password)
      setDone(true)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-wrap">
      {invalid ? (
        <div className="card login-card">
          <Empty icon={Link2Off} title="This link does not work">
            {invalid}
          </Empty>
        </div>
      ) : username === null ? (
        <Loader />
      ) : done ? (
        <div className="card login-card stack">
          <div className="success-mark">
            <Check />
          </div>
          <div>
            <h1 style={{ fontSize: '1.7rem' }}>Password saved</h1>
            <p className="muted small" style={{ marginTop: 4 }}>
              You can now log in as <strong>{username}</strong>.
            </p>
          </div>
          <Link to="/admin/login" className="btn block">
            Go to login
          </Link>
        </div>
      ) : (
        <form className="card login-card stack" onSubmit={submit}>
          <div className="step-num" style={{ marginBottom: 0 }}>
            <KeyRound />
          </div>
          <div>
            <h1 style={{ fontSize: '1.7rem' }}>Choose your password</h1>
            <p className="muted small" style={{ marginTop: 4 }}>
              For the account <strong>{username}</strong>. Only you will know it - it is never shown to anyone else.
            </p>
          </div>
          {/* Lets password managers save the right username with the new password. */}
          <input type="text" autoComplete="username" value={username} readOnly hidden />
          <Field label="New password" hint="At least 12 characters. A few random words works well.">
            <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={12} autoFocus required />
          </Field>
          <Field label="Type it again">
            <input className="input" type="password" value={repeat} onChange={(e) => setRepeat(e.target.value)} autoComplete="new-password" required />
          </Field>
          <FormError message={error} />
          <Button type="submit" block loading={busy}>
            Save password
          </Button>
        </form>
      )}
    </div>
  )
}
