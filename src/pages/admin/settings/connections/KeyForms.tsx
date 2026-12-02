import { useState, type FormEvent } from 'react'
import type { Connections } from '../../../../../shared/types'
import { api } from '../../../../api'
import { Button, Field, FormError, Switch, useToast } from '../../../../ui'
import { Out, Steps, type FormProps } from './Card'

/** Runs a save, shows what went wrong, and hands the fresh state on. */
function useSave(onSaved: FormProps['onSaved'], done: string) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const save = async (e: FormEvent, action: () => Promise<Connections>) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const next = await action()
      toast(done)
      onSaved(next)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, save }
}

/** PayPal Checkout: clients pay on their tracking page and the payment records itself. */
export function PaypalForm({ paypal, onSaved }: FormProps & { paypal: Connections['paypal'] }) {
  const [form, setForm] = useState({ clientId: paypal.clientId, secret: '', sandbox: paypal.sandbox })
  const { busy, error, save } = useSave(onSaved, 'PayPal is connected')
  return (
    <form className="stack" onSubmit={(e) => void save(e, () => api.savePaypal(form))}>
      <Steps>
        <li>
          You need a PayPal <strong>Business</strong> account. A personal account can be switched to one for free in PayPal's settings.
        </li>
        <li>
          Open <Out href="https://developer.paypal.com/dashboard/applications">developer.paypal.com/dashboard/applications</Out> and log in with that
          account.
        </li>
        <li>
          Switch the toggle at the top from Sandbox to <strong>Live</strong>, then press <strong>Create App</strong>. Any name works; the type is "Merchant".
        </li>
        <li>
          Copy the app's <strong>Client ID</strong> and <strong>Secret</strong> and paste them below.
        </li>
      </Steps>
      <Field label="Client ID">
        <input className="input" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} autoComplete="off" required />
      </Field>
      <Field label="Secret" hint={paypal.hasSecret ? 'Leave empty to keep the one that is saved.' : undefined}>
        <input className="input" type="password" value={form.secret} onChange={(e) => setForm({ ...form, secret: e.target.value })} autoComplete="off" required={!paypal.hasSecret} />
      </Field>
      <Switch
        checked={form.sandbox}
        onChange={(sandbox) => setForm({ ...form, sandbox })}
        title="These are Sandbox (test) keys"
        description="For trying payments with PayPal's fake money first. Leave off for real payments."
      />
      <FormError message={error} />
      <div>
        <Button type="submit" loading={busy}>
          Check the keys and connect
        </Button>
      </div>
    </form>
  )
}

/** A Discord channel that gets a message for every request, client message, payment and review. */
export function DiscordForm({ onSaved }: FormProps) {
  const [url, setUrl] = useState('')
  const { busy, error, save } = useSave(onSaved, 'Discord is connected')
  return (
    <form className="stack" onSubmit={(e) => void save(e, () => api.saveDiscord(url.trim()))}>
      <Steps>
        <li>
          In Discord, pick the channel the messages should go to. A private channel on your own server works best: what arrives there includes clients' names
          and messages.
        </li>
        <li>
          Open the channel's settings (the cog next to its name), then <strong>Integrations</strong> and <strong>Webhooks</strong>.
        </li>
        <li>
          Press <strong>New Webhook</strong>, then <strong>Copy Webhook URL</strong>, and paste it below.
        </li>
      </Steps>
      <Field label="Webhook URL" hint="Treat it like a password: anyone who has it can post in that channel. It is never shown here again.">
        <input className="input" type="password" value={url} onChange={(e) => setUrl(e.target.value)} autoComplete="off" required placeholder="https://discord.com/api/webhooks/..." />
      </Field>
      <FormError message={error} />
      <div>
        <Button type="submit" loading={busy}>
          Post a test message and connect
        </Button>
      </div>
    </form>
  )
}

/** The spam check on the request form (Cloudflare Turnstile). */
export function CaptchaForm({ captcha, onSaved }: FormProps & { captcha: Connections['captcha'] }) {
  const [form, setForm] = useState({ siteKey: captcha.siteKey, secret: '' })
  const { busy, error, save } = useSave(onSaved, 'The spam check is on')
  return (
    <form className="stack" onSubmit={(e) => void save(e, () => api.saveCaptcha(form))}>
      <Steps>
        <li>
          Create a free account at <Out href="https://dash.cloudflare.com/sign-up">cloudflare.com</Out>, or log in.
        </li>
        <li>
          In the Cloudflare dashboard, open <strong>Turnstile</strong> and press <strong>Add widget</strong>.
        </li>
        <li>
          Give it any name, add this site's address (<code>{window.location.hostname}</code>) as the hostname, and keep the mode on <strong>Managed</strong>.
        </li>
        <li>
          Cloudflare shows a <strong>Site Key</strong> and a <strong>Secret Key</strong>. Paste both below.
        </li>
      </Steps>
      <Field label="Site Key">
        <input className="input" value={form.siteKey} onChange={(e) => setForm({ ...form, siteKey: e.target.value })} autoComplete="off" required />
      </Field>
      <Field label="Secret Key" hint={captcha.hasSecret ? 'Leave empty to keep the one that is saved.' : undefined}>
        <input className="input" type="password" value={form.secret} onChange={(e) => setForm({ ...form, secret: e.target.value })} autoComplete="off" required={!captcha.hasSecret} />
      </Field>
      <FormError message={error} />
      <div>
        <Button type="submit" loading={busy}>
          Check the keys and switch on
        </Button>
      </div>
    </form>
  )
}
