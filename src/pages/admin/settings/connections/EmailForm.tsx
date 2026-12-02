import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { emailConnectionSchema } from '../../../../../shared/schemas/connections'
import type { Connections } from '../../../../../shared/types'
import { api } from '../../../../api'
import { useSave } from '../../../../api/save'
import { firstError } from '../../../../forms'
import { Button, Field, FormError } from '../../../../ui'
import type { FormProps } from './Card'
import { SERVICES, type ServiceKey } from './emailServices'

/** The provider follows from the service picked above the boxes; the server checks the port. */
const schema = emailConnectionSchema.omit({ provider: true }).extend({ port: z.string() })

/** Picks the service this connection was made with, to reopen the form where it was left. */
function serviceOf(email: Connections['email']): ServiceKey {
  if (!email.on) return 'brevo'
  if (email.provider !== 'smtp') return email.provider
  return email.host === SERVICES.gmail.host ? 'gmail' : 'smtp'
}

/** Connects email. Saving sends a real test message first, so a typo never fails silently later. */
export function EmailForm({ email, onSaved }: FormProps & { email: Connections['email'] }) {
  const [service, setService] = useState<ServiceKey>(serviceOf(email))
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      host: email.host,
      port: String(email.port || 587),
      user: email.user,
      secret: '',
      from: email.from,
      notify: email.notify,
    },
  })
  const chosen = SERVICES[service]
  const connect = useSave({
    showsOwnError: true,
    save: api.saveEmail,
    done: (saved) => `Email is connected. A test message is on its way to ${saved.email.notify}.`,
    onSaved,
  })
  const submit = form.handleSubmit((values) =>
    connect.mutate({
      ...values,
      provider: chosen.provider,
      host: chosen.host ?? values.host,
      port: chosen.host ? 587 : Number(values.port),
      // With Gmail the login and the sender are the same address, so it is asked for once.
      user: service === 'gmail' ? values.from : values.user,
      notify: values.notify || values.from,
    }),
  )

  return (
    <form className="stack" onSubmit={submit}>
      <div className="segmented" role="group" aria-label="Email service">
        {(Object.keys(SERVICES) as ServiceKey[]).map((key) => (
          <button key={key} type="button" aria-pressed={service === key} onClick={() => setService(key)}>
            {SERVICES[key].label}
          </button>
        ))}
      </div>
      <p className="muted small">{chosen.about}</p>
      {chosen.steps}
      <div className="form-grid">
        {service === 'smtp' && (
          <>
            <Field label="Mail server (host)">
              <input className="input" {...form.register('host')} placeholder="smtp.example.com" required />
            </Field>
            <Field label="Port" hint="Usually 587.">
              <input className="input" {...form.register('port')} inputMode="numeric" required />
            </Field>
            <Field label="Username" className="full">
              <input className="input" {...form.register('user')} autoComplete="off" />
            </Field>
          </>
        )}
        <Field
          label={chosen.secretLabel}
          className="full"
          hint={email.hasSecret ? 'Leave empty to keep the one that is saved.' : undefined}
        >
          <input
            className="input"
            type="password"
            {...form.register('secret')}
            autoComplete="off"
            required={!email.hasSecret}
          />
        </Field>
        <Field label="Send emails from" hint={chosen.fromHint}>
          <input className="input" type="email" {...form.register('from')} placeholder="you@example.com" required />
        </Field>
        <Field
          label="Send my notifications to"
          hint="New requests, reviews and payments. Empty uses the address on the left."
        >
          <input className="input" type="email" {...form.register('notify')} placeholder="you@example.com" />
        </Field>
      </div>
      <FormError message={firstError(form.formState.errors, connect.error)} />
      <div>
        <Button type="submit" loading={connect.isPending}>
          Connect and send a test email
        </Button>
      </div>
    </form>
  )
}
