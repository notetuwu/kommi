import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { Check, KeyRound, Link2Off } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, useParams } from 'react-router'
import { z } from 'zod'
import { choosePasswordSchema } from '../../../shared/schemas/account'
import { api } from '../../api'
import { queries } from '../../api/queries'
import { useSave } from '../../api/save'
import { firstError } from '../../forms'
import { Button, Empty, Field, FormError, Loader } from '../../ui'

const schema = choosePasswordSchema.extend({ repeat: z.string() }).refine((form) => form.password === form.repeat, {
  message: 'The two passwords do not match.',
  path: ['repeat'],
})

/** Where an invited person chooses the password for their new account. */
export default function Invite() {
  const { token = '' } = useParams()
  const invite = useQuery(queries.invite(token))
  const username = invite.data?.username
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { password: '', repeat: '' } })
  const accept = useSave({ showsOwnError: true, save: (password: string) => api.acceptInvite(token, password) })

  const ready = !invite.error && username !== undefined

  return (
    <div className="login-wrap">
      {invite.error && (
        <div className="card login-card">
          <Empty icon={Link2Off} title="This link does not work">
            {invite.error.message}
          </Empty>
        </div>
      )}
      {!invite.error && username === undefined && <Loader />}
      {ready && accept.isSuccess && (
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
      )}
      {ready && !accept.isSuccess && (
        <form className="card login-card stack" onSubmit={form.handleSubmit(({ password }) => accept.mutate(password))}>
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
            <input
              className="input"
              type="password"
              {...form.register('password')}
              autoComplete="new-password"
              minLength={12}
              autoFocus
              required
            />
          </Field>
          <Field label="Type it again">
            <input
              className="input"
              type="password"
              {...form.register('repeat')}
              autoComplete="new-password"
              required
            />
          </Field>
          <FormError message={firstError(form.formState.errors, accept.error)} />
          <Button type="submit" block loading={accept.isPending}>
            Save password
          </Button>
        </form>
      )}
    </div>
  )
}
