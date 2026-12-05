import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CreditCard, Mail, MessagesSquare, ShieldCheck, Wallet } from 'lucide-react'
import type { Connections } from '../../../../shared/types'
import { queries } from '../../../api/queries'
import { Loader } from '../../../ui'
import { ConnectionCard } from './connections/Card'
import { EmailForm } from './connections/EmailForm'
import { CaptchaForm, DiscordForm, PaypalForm } from './connections/KeyForms'
import { StripeForm } from './connections/StripeForm'

/** Email, payments and the spam check: each is connected by pasting a key, with the steps shown right there. */
export function ConnectionCards({ isOwner, onChange }: { isOwner: boolean; onChange: () => void }) {
  const cache = useQueryClient()
  const { data } = useQuery(queries.connections())

  if (!data) return <Loader />

  const changed = (next: Connections) => {
    cache.setQueryData(queries.connections().queryKey, next)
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
        icon={CreditCard}
        title="Card payments (Stripe)"
        name="stripe"
        state={data.stripe}
        summary={
          data.stripe.test
            ? 'Test mode: pay with Stripe test cards, no real money moves.'
            : 'Taking real card payments.'
        }
        about="Clients pay by card (and Apple Pay or Google Pay where available) on Stripe's page, then come back to their tracking page, where the payment is recorded by itself. Works next to PayPal or instead of it."
        isOwner={isOwner}
        onChange={changed}
        form={(props) => <StripeForm stripe={data.stripe} {...props} />}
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
