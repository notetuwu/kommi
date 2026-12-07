import { CreditCard } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router'
import type { PublicTrack } from '../../../shared/types'
import { api } from '../../api'
import { useSave } from '../../api/save'
import { Button, useToast } from '../../ui'

/** Sends the client to Stripe's page to pay by card. */
export function CardPayButton({
  code,
  amount,
  tip = 0,
  label,
  primary,
}: {
  code: string
  amount: number
  /** A tip on top, in cents. */
  tip?: number
  label: string
  primary: boolean
}) {
  const start = useSave({
    save: () => api.payByCard(code, amount, tip),
    onSaved: ({ url }) => window.location.assign(url),
  })
  return (
    <Button
      block
      variant={primary ? 'primary' : 'secondary'}
      style={{ marginTop: primary ? 16 : 8 }}
      loading={start.isPending || start.isSuccess}
      onClick={() => start.mutate()}
    >
      {!start.isPending && !start.isSuccess && <CreditCard />}
      {label}
    </Button>
  )
}

/**
 * Back from Stripe: the address carries the payment's session, which is checked with Stripe once and
 * recorded. The address is then tidied, so reloading the page does not check it again.
 */
export function useCardReturn(code: string | undefined, onPaid: (track: PublicTrack, amount: number) => void) {
  const [params, setParams] = useSearchParams()
  const session = params.get('stripe')
  const toast = useToast()
  const done = useRef<string | null>(null)
  useEffect(() => {
    if (!code || !session || done.current === session) return
    done.current = session

    setParams(
      (current) => {
        current.delete('stripe')
        return current
      },
      { replace: true },
    )

    api.confirmCard(code, session).then(
      (track) => {
        const latest = [...track.payments].sort((a, b) => b.id - a.id)[0]
        onPaid(track, latest?.amount ?? 0)
      },
      (err: Error) => toast(err.message, 'error'),
    )
  }, [code, session, setParams, onPaid, toast])
}
