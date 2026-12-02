import type { ReactNode } from 'react'
import type { EmailProvider } from '../../../../../shared/types'
import { Out, Steps } from './Card'

export type ServiceKey = 'brevo' | 'gmail' | 'resend' | 'smtp'

interface Service {
  label: string
  provider: EmailProvider
  /** Fixed mail server, for services that are reached over SMTP with known settings. */
  host?: string
  about: string
  steps: ReactNode
  secretLabel: string
  fromHint: string
}

/** The email services offered, each with the steps for getting its key. */
export const SERVICES: Record<ServiceKey, Service> = {
  brevo: {
    label: 'Brevo',
    provider: 'brevo',
    about: 'A free email service that works on every kind of hosting. A good choice if you are not sure.',
    steps: (
      <Steps>
        <li>
          Create a free account at <Out href="https://www.brevo.com">brevo.com</Out>.
        </li>
        <li>
          In Brevo, open <strong>Senders, Domains &amp; Dedicated IPs</strong> and add the email address your emails
          should come from. Brevo sends you a message to confirm that the address is yours.
        </li>
        <li>
          Open <strong>Settings → SMTP &amp; API → API keys</strong>, press <strong>Generate a new API key</strong> and
          copy it. It is shown only once.
        </li>
        <li>Paste the key below, with the same address you confirmed in Brevo.</li>
      </Steps>
    ),
    secretLabel: 'Brevo API key',
    fromHint: 'The address you confirmed in Brevo.',
  },
  gmail: {
    label: 'Gmail',
    provider: 'smtp',
    host: 'smtp.gmail.com',
    about:
      'Sends from your own Gmail address. Works on your own server; some hosting services (Railway, Render) block it. If the test fails there, use Brevo.',
    steps: (
      <Steps>
        <li>
          Switch on 2-Step Verification for your Google account at{' '}
          <Out href="https://myaccount.google.com/security">myaccount.google.com/security</Out>, if it is not on yet.
        </li>
        <li>
          Open <Out href="https://myaccount.google.com/apppasswords">myaccount.google.com/apppasswords</Out>, type a
          name such as "Commissions" and press <strong>Create</strong>.
        </li>
        <li>
          Google shows a 16-letter password. Paste it below. It is not your normal Google password, and you can delete
          it there at any time.
        </li>
      </Steps>
    ),
    secretLabel: 'App password from Google',
    fromHint: 'Your Gmail address.',
  },
  resend: {
    label: 'Resend',
    provider: 'resend',
    about:
      'For sending from an address on your own domain, such as hello@yourname.com. Needs a few records added where your domain is managed.',
    steps: (
      <Steps>
        <li>
          Create a free account at <Out href="https://resend.com">resend.com</Out>.
        </li>
        <li>
          Open <strong>Domains</strong>, add your domain, and add the records it lists where your domain is managed.
          Wait until Resend shows it as verified.
        </li>
        <li>
          Open <strong>API Keys</strong>, create a key and copy it.
        </li>
        <li>Paste the key below. The sending address must be on the domain you verified.</li>
      </Steps>
    ),
    secretLabel: 'Resend API key',
    fromHint: 'An address on your verified domain.',
  },
  smtp: {
    label: 'Other',
    provider: 'smtp',
    about:
      'Any other mail service. It will list these settings under "SMTP". Some hosting services block SMTP; if the test times out, use Brevo.',
    steps: null,
    secretLabel: 'Password',
    fromHint: 'An address this mail service lets you send from.',
  },
}
