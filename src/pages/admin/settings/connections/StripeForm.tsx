import { useState } from 'react'
import type { Connections } from '../../../../../shared/types'
import { api } from '../../../../api'
import { useSave } from '../../../../api/save'
import { Button, Field, FormError } from '../../../../ui'
import { type FormProps, Out, Steps } from './Card'

/** Card payments with Stripe: clients pay on Stripe's page and the payment records itself. */
export function StripeForm({ stripe, onSaved }: FormProps & { stripe: Connections['stripe'] }) {
  const [secret, setSecret] = useState('')
  const connect = useSave({ save: api.saveStripe, done: 'Stripe is connected', onSaved, showsOwnError: true })

  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        connect.mutate({ secret })
      }}
    >
      <Steps>
        <li>
          Make a Stripe account at <Out href="https://dashboard.stripe.com/register">stripe.com</Out> and finish setting
          up payouts, so the money can reach your bank.
        </li>
        <li>
          Open <Out href="https://dashboard.stripe.com/apikeys">dashboard.stripe.com/apikeys</Out> and reveal the{' '}
          <strong>Secret key</strong>. It starts with sk_live_ (or sk_test_ to try it with test cards first).
        </li>
        <li>Paste it below. It stays on your server and is never shown again, not even here.</li>
      </Steps>
      <Field label="Secret key" hint={stripe.hasSecret ? 'Leave empty to keep the one that is saved.' : undefined}>
        <input
          className="input"
          type="password"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          autoComplete="off"
          placeholder="sk_live_..."
          required={!stripe.hasSecret}
        />
      </Field>
      <FormError message={connect.error?.message ?? null} />
      <div>
        <Button type="submit" loading={connect.isPending}>
          Check the key and connect
        </Button>
      </div>
    </form>
  )
}
