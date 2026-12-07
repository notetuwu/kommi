import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { Ban, Plus, ShieldAlert, X } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { blockSchema } from '../../../shared/schemas/spam'
import type { AdminSession } from '../../../shared/types'
import { api } from '../../api'
import { queries } from '../../api/queries'
import { useSave } from '../../api/save'
import { formatDate } from '../../lib'
import { Button, Switch } from '../../ui'

/** Settings card: what keeps fake requests out, and who is blocked. */
export default function SpamCard({
  session,
  confirmRequests,
  onConfirmRequests,
}: {
  session: AdminSession | null
  confirmRequests: boolean
  onConfirmRequests: (value: boolean) => void
}) {
  const { data: blocks } = useQuery(queries.blocks())
  const form = useForm({ resolver: zodResolver(blockSchema), defaultValues: { value: '' } })

  const add = useSave({
    save: api.addBlock,
    stores: queries.blocks(),
    done: 'Blocked',
    onSaved: () => form.reset(),
  })

  const remove = useSave({ save: api.removeBlock, stores: queries.blocks(), done: 'Unblocked' })

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <ShieldAlert /> Spam protection
        </h3>
      </div>
      <div className="stack">
        {session?.emailEnabled ? (
          <Switch
            checked={confirmRequests}
            onChange={onConfirmRequests}
            title="Requests must be confirmed by email"
            description="The form asks for an email address and sends a confirmation link. A request only reaches you once that link is opened; unconfirmed ones disappear after 48 hours. The same goes for the waitlist: a place only counts once it is confirmed from the inbox."
          />
        ) : (
          <p className="muted small">
            <strong>Email confirmation is off</strong> because email is not connected yet (see Connections above). Once
            it is, requests only reach you after the sender confirms them from their inbox.
          </p>
        )}
        <div className="row between wrap">
          <span>
            <strong style={{ fontWeight: 600 }}>Spam check on the forms</strong>
            <span className="muted small" style={{ display: 'block' }}>
              {session?.captchaEnabled
                ? 'Visitors pass an automatic check (Cloudflare Turnstile) before they can send a request or join the waitlist.'
                : 'Not switched on yet. Set it up under Connections above.'}
            </span>
          </span>
          {session && (
            <span className={`badge ${session.captchaEnabled ? 'p-paid' : 'p-none'}`}>
              {session.captchaEnabled ? 'On' : 'Not set up'}
            </span>
          )}
        </div>

        <div>
          <strong style={{ fontWeight: 600 }}>Blocked senders</strong>
          <p className="muted small" style={{ marginTop: 2 }}>
            Requests from these are dropped without a trace; the sender still sees "request sent". Block someone from
            their commission, or when deleting several at once.
          </p>
          {blocks?.map((block) => (
            <div key={block.id} className="line-item">
              <Ban style={{ width: 15, height: 15, flex: 'none', color: 'var(--muted)' }} />
              <div className="grow">
                <strong className="clamp1" style={{ display: 'block', fontWeight: 600 }}>
                  {block.value}
                </strong>
                <div className="muted small">
                  {block.kind === 'ip' ? 'Network address' : 'Contact'} · blocked {formatDate(block.createdAt)}
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => remove.mutate(block.id)}>
                <X />
                Unblock
              </Button>
            </div>
          ))}
          {blocks?.length === 0 && (
            <p className="muted small" style={{ marginTop: 10 }}>
              Nobody is blocked.
            </p>
          )}
          <form
            className="row"
            style={{ marginTop: 12 }}
            onSubmit={form.handleSubmit(({ value }) => add.mutate(value))}
          >
            <input
              className="input grow"
              {...form.register('value')}
              maxLength={160}
              placeholder="Email address or contact to block"
              aria-label="Email address or contact to block"
            />
            <Button type="submit" variant="secondary" loading={add.isPending} disabled={!form.watch('value')?.trim()}>
              {!add.isPending && <Plus />}
              Block
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
