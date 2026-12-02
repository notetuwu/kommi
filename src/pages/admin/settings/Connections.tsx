import { Mail, MessagesSquare, ShieldCheck, Wallet } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Connections } from '../../../../shared/types'
import { api } from '../../../api'
import { Loader, useToast } from '../../../ui'
import { ConnectionCard } from './connections/Card'
import { EmailForm } from './connections/EmailForm'
import { CaptchaForm, DiscordForm, PaypalForm } from './connections/KeyForms'

/** Email, payments and the spam check: each is connected by pasting a key, with the steps shown right there. */
export function ConnectionCards({ isOwner, onChange }: { isOwner: boolean; onChange: () => void }) {
  const toast = useToast()
  const [data, setData] = useState<Connections | null>(null)

  useEffect(() => {
    api
      .connections()
      .then(setData)
      .catch((err: Error) => toast(err.message, 'error'))
  }, [toast])

  if (!data) return <Loader />

  const changed = (next: Connections) => {
    setData(next)
    onChange()
  }

  return (
    <>
      <ConnectionCard
        icon={Mail}
        title="Email"
        name="email"
        state={data.email}
        summary={data.email.from}
        about="Lets the site email you about new requests, and your clients about their commission. It also makes clients confirm their request from their inbox, which stops most spam."
        isOwner={isOwner}
        onChange={changed}
        form={(props) => <EmailForm email={data.email} {...props} />}
      />
      <ConnectionCard
        icon={Wallet}
        title="PayPal payments"
        name="paypal"
        state={data.paypal}
        summary={data.paypal.sandbox ? 'Test mode (Sandbox): no real money moves.' : 'Taking real payments.'}
        about="Clients pay right on their tracking page, and the payment is recorded on the commission by itself. Without it, you can still add a PayPal.me link above and record payments by hand."
        isOwner={isOwner}
        onChange={changed}
        form={(props) => <PaypalForm paypal={data.paypal} {...props} />}
      />
      <ConnectionCard
        icon={ShieldCheck}
        title="Spam check"
        name="captcha"
        state={data.captcha}
        summary=""
        about="An automatic check (Cloudflare Turnstile) that visitors pass before they can send a request. Free, and invisible for most people."
        isOwner={isOwner}
        onChange={changed}
        form={(props) => <CaptchaForm captcha={data.captcha} {...props} />}
      />
      <ConnectionCard
        icon={MessagesSquare}
        title="Discord notifications"
        name="discord"
        state={data.discord}
        summary="Posting to your channel."
        about="Posts a message in a Discord channel of yours for every new request, client message, approval, payment and review, each with a link straight to the commission. Works alongside email, or on its own."
        isOwner={isOwner}
        onChange={changed}
        form={(props) => <DiscordForm {...props} />}
      />
    </>
  )
}
