import { useQuery } from '@tanstack/react-query'
import { BellRing, Send, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { api } from '../../../api'
import { queries } from '../../../api/queries'
import { useSave } from '../../../api/save'
import { formatDate } from '../../../lib'
import { useSite } from '../../../site'
import { Button, Field, Switch } from '../../../ui'
import type { LookProps } from './Appearance'

/** A whole number typed into a field; empty or anything else counts as zero. */
export const wholeNumber = (value: string, max: number): number => {
  const n = Number(value)
  return Number.isInteger(n) && n > 0 ? Math.min(n, max) : 0
}

/** How many commissions run at once, and the people waiting to hear that there is room again. */
export function SlotsCard({ form, setForm }: LookProps) {
  const { site } = useSite()
  const waitlist = useQuery(queries.waitlist())
  const removeEntry = useSave({ save: api.removeFromWaitlist, stores: queries.waitlist() })
  const notifyAll = useSave({
    save: api.notifyWaitlist,
    refreshes: [queries.waitlist()],
    done: ({ sent }) => `${sent} ${sent === 1 ? 'email is' : 'emails are'} on the way`,
  })
  const entries = waitlist.data ?? null
  const [showAll, setShowAll] = useState(false)
  const sending = notifyAll.isPending

  const notify = () => {
    if (!entries?.length) return
    const who = entries.length === 1 ? 'the one person' : `all ${entries.length} people`
    if (!window.confirm(`Email ${who} on the waitlist that commissions are open?`)) return
    notifyAll.mutate()
  }

  const shown = showAll ? (entries ?? []) : (entries ?? []).slice(0, 5)

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <BellRing /> Slots and waitlist
        </h3>
        {entries && entries.length > 0 && (
          <Button variant="secondary" size="sm" loading={sending} disabled={!site.waitlist} onClick={notify}>
            {!sending && <Send />}
            Email the waitlist
          </Button>
        )}
      </div>
      <Field
        label="Commissions at once"
        hint="Requests, queued and running commissions each take a slot. When all are taken the site says so and stops taking requests, then opens again by itself as you finish or decline. Each type can have its own limit too."
      >
        <input
          className="input"
          style={{ maxWidth: 160 }}
          value={form.slots || ''}
          onChange={(e) => setForm((f) => ({ ...f, slots: wholeNumber(e.target.value, 999) }))}
          inputMode="numeric"
          placeholder="No limit"
        />
      </Field>
      <Switch
        checked={form.waitlistAuto}
        onChange={(waitlistAuto) => setForm((f) => ({ ...f, waitlistAuto }))}
        title="Email the waitlist when I open commissions"
        description="Goes out by itself when you switch commissions from closed to open. Slots that free up one by one do not send anything: use the button for those."
      />
      <div>
        <span className="label">Waitlist</span>
        {!site.waitlist ? (
          <p className="muted small" style={{ marginTop: 4 }}>
            Connect email under Connections first. Visitors can then leave their address while you are closed or full,
            and get told when you open again.
          </p>
        ) : !entries ? null : entries.length === 0 ? (
          <p className="muted small" style={{ marginTop: 4 }}>
            Nobody yet. While you are closed or full, your page offers visitors to leave their email address.
          </p>
        ) : (
          <>
            <p className="muted small" style={{ margin: '4px 0 6px' }}>
              {entries.length} {entries.length === 1 ? 'person is' : 'people are'} waiting. They stay on the list until
              they leave it with the link in each email.
            </p>
            {shown.map((entry) => (
              <div key={entry.id} className="line-item">
                <div className="grow">
                  <strong className="clamp1" style={{ fontWeight: 600 }}>
                    {entry.email}
                  </strong>
                  <div className="muted small">
                    Joined {formatDate(entry.createdAt)}
                    {entry.notifiedAt && ` · last emailed ${formatDate(entry.notifiedAt)}`}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${entry.email}`}
                  onClick={() => removeEntry.mutate(entry.id)}
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
            {entries.length > 5 && (
              <Button variant="ghost" size="sm" onClick={() => setShowAll(!showAll)}>
                {showAll ? 'Show fewer' : `Show all ${entries.length}`}
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
