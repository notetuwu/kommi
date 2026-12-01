import { Ban, Plus, ShieldAlert, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import type { AdminSession, Block } from '../../../shared/types'
import { api } from '../../api'
import { formatDate } from '../../lib'
import { Button, Switch, useToast } from '../../ui'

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
  const toast = useToast()
  const [blocks, setBlocks] = useState<Block[] | null>(null)
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api
      .blocks()
      .then(setBlocks)
      .catch((err: Error) => toast(err.message, 'error'))
  }, [toast])

  const add = async (e: FormEvent) => {
    e.preventDefault()
    if (!value.trim()) return
    setBusy(true)
    try {
      setBlocks(await api.addBlock(value))
      setValue('')
      toast('Blocked')
    } catch (err) {
      toast((err as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (block: Block) => {
    try {
      setBlocks(await api.removeBlock(block.id))
      toast('Unblocked')
    } catch (err) {
      toast((err as Error).message, 'error')
    }
  }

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
            description="The form asks for an email address and sends a confirmation link. A request only reaches you once that link is opened; unconfirmed ones disappear after 48 hours."
          />
        ) : (
          <p className="muted small">
            <strong>Email confirmation is off</strong> because email is not connected yet (see Connections above). Once it is, requests
            only reach you after the sender confirms them from their inbox.
          </p>
        )}
        <div className="row between wrap">
          <span>
            <strong style={{ fontWeight: 600 }}>Spam check on the request form</strong>
            <span className="muted small" style={{ display: 'block' }}>
              {session?.captchaEnabled
                ? 'Visitors pass an automatic check (Cloudflare Turnstile) before they can send a request.'
                : 'Not switched on yet. Set it up under Connections above.'}
            </span>
          </span>
          {session && <span className={`badge ${session.captchaEnabled ? 'p-paid' : 'p-none'}`}>{session.captchaEnabled ? 'On' : 'Not set up'}</span>}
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
              <Button variant="ghost" size="sm" onClick={() => void remove(block)}>
                <X />
                Unblock
              </Button>
            </div>
          ))}
          {blocks?.length === 0 && <p className="muted small" style={{ marginTop: 10 }}>Nobody is blocked.</p>}
          <form className="row" style={{ marginTop: 12 }} onSubmit={add}>
            <input
              className="input grow"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              maxLength={160}
              placeholder="Email address or contact to block"
              aria-label="Email address or contact to block"
            />
            <Button type="submit" variant="secondary" loading={busy} disabled={!value.trim()}>
              {!busy && <Plus />}
              Block
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
