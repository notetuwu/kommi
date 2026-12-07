import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import {
  captchaConnectionSchema,
  discordConnectionSchema,
  paypalConnectionSchema,
} from '../../../../../shared/schemas/connections'
import type { Connections } from '../../../../../shared/types'
import { api } from '../../../../api'
import { useSave } from '../../../../api/save'
import { firstError } from '../../../../forms'
import { Button, Field, FormError, Switch } from '../../../../ui'
import { type FormProps, Out, Steps } from './Card'

/** Saves a connection and hands the fresh state on. */
function useConnect<Input>(save: (input: Input) => Promise<Connections>, onSaved: FormProps['onSaved'], done: string) {
  return useSave({ save, done, onSaved, showsOwnError: true })
}

/** PayPal Checkout: clients pay on their tracking page and the payment records itself. */
export function PaypalForm({ paypal, onSaved }: FormProps & { paypal: Connections['paypal'] }) {
  const form = useForm({
    resolver: zodResolver(paypalConnectionSchema),
    defaultValues: { clientId: paypal.clientId, secret: '', sandbox: paypal.sandbox },
  })

  const connect = useConnect(api.savePaypal, onSaved, 'PayPal is connected')

  return (
    <form className="stack" onSubmit={form.handleSubmit((values) => connect.mutate(values))}>
      <Steps>
        <li>
          You need a PayPal <strong>Business</strong> account. A personal account can be switched to one for free in
          PayPal's settings.
        </li>
        <li>
          Open{' '}
          <Out href="https://developer.paypal.com/dashboard/applications">
            developer.paypal.com/dashboard/applications
          </Out>{' '}
          and log in with that account.
        </li>
        <li>
          Switch the toggle at the top from Sandbox to <strong>Live</strong>, then press <strong>Create App</strong>.
          Any name works; the type is "Merchant".
        </li>
        <li>
          Copy the app's <strong>Client ID</strong> and <strong>Secret</strong> and paste them below.
        </li>
      </Steps>
      <Field label="Client ID">
        <input className="input" {...form.register('clientId')} autoComplete="off" required />
      </Field>
      <Field label="Secret" hint={paypal.hasSecret ? 'Leave empty to keep the one that is saved.' : undefined}>
        <input
          className="input"
          type="password"
          {...form.register('secret')}
          autoComplete="off"
          required={!paypal.hasSecret}
        />
      </Field>
      <Controller
        control={form.control}
        name="sandbox"
        render={({ field }) => (
          <Switch
            checked={field.value === true}
            onChange={field.onChange}
            title="These are Sandbox (test) keys"
            description="For trying payments with PayPal's fake money first. Leave off for real payments."
          />
        )}
      />
      <FormError message={firstError(form.formState.errors, connect.error)} />
      <div>
        <Button type="submit" loading={connect.isPending}>
          Check the keys and connect
        </Button>
      </div>
    </form>
  )
}

/** A Discord channel that gets a message for every request, client message, payment and review. */
export function DiscordForm({ onSaved }: FormProps) {
  const form = useForm({ resolver: zodResolver(discordConnectionSchema), defaultValues: { url: '' } })
  const connect = useConnect(api.saveDiscord, onSaved, 'Discord is connected')

  return (
    <form className="stack" onSubmit={form.handleSubmit(({ url }) => connect.mutate(url))}>
      <Steps>
        <li>
          In Discord, pick the channel the messages should go to. A private channel on your own server works best: what
          arrives there includes clients' names and messages.
        </li>
        <li>
          Open the channel's settings (the cog next to its name), then <strong>Integrations</strong> and{' '}
          <strong>Webhooks</strong>.
        </li>
        <li>
          Press <strong>New Webhook</strong>, then <strong>Copy Webhook URL</strong>, and paste it below.
        </li>
      </Steps>
      <Field
        label="Webhook URL"
        hint="Treat it like a password: anyone who has it can post in that channel. It is never shown here again."
      >
        <input
          className="input"
          type="password"
          {...form.register('url')}
          autoComplete="off"
          required
          placeholder="https://discord.com/api/webhooks/..."
        />
      </Field>
      <FormError message={firstError(form.formState.errors, connect.error)} />
      <div>
        <Button type="submit" loading={connect.isPending}>
          Post a test message and connect
        </Button>
      </div>
    </form>
  )
}

/** The spam check on the request form (Cloudflare Turnstile). */
export function CaptchaForm({ captcha, onSaved }: FormProps & { captcha: Connections['captcha'] }) {
  const form = useForm({
    resolver: zodResolver(captchaConnectionSchema),
    defaultValues: { siteKey: captcha.siteKey, secret: '' },
  })

  const connect = useConnect(api.saveCaptcha, onSaved, 'The spam check is on')

  return (
    <form className="stack" onSubmit={form.handleSubmit((values) => connect.mutate(values))}>
      <Steps>
        <li>
          Create a free account at <Out href="https://dash.cloudflare.com/sign-up">cloudflare.com</Out>, or log in.
        </li>
        <li>
          In the Cloudflare dashboard, open <strong>Turnstile</strong> and press <strong>Add widget</strong>.
        </li>
        <li>
          Give it any name, add this site's address (<code>{window.location.hostname}</code>) as the hostname, and keep
          the mode on <strong>Managed</strong>.
        </li>
        <li>
          Cloudflare shows a <strong>Site Key</strong> and a <strong>Secret Key</strong>. Paste both below.
        </li>
      </Steps>
      <Field label="Site Key">
        <input className="input" {...form.register('siteKey')} autoComplete="off" required />
      </Field>
      <Field label="Secret Key" hint={captcha.hasSecret ? 'Leave empty to keep the one that is saved.' : undefined}>
        <input
          className="input"
          type="password"
          {...form.register('secret')}
          autoComplete="off"
          required={!captcha.hasSecret}
        />
      </Field>
      <FormError message={firstError(form.formState.errors, connect.error)} />
      <div>
        <Button type="submit" loading={connect.isPending}>
          Check the keys and switch on
        </Button>
      </div>
    </form>
  )
}
