import { useQuery } from '@tanstack/react-query'
import { BellRing, Send, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { formatDate, formatDateTime } from '../../../../lib'
import { useSite } from '../../../../site'
import { Button, Field, Switch } from '../../../../ui'
import { Choice } from '../LookParts'
import type { LookProps } from '../look/Appearance'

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
        description="Goes out by itself when you switch commissions from closed to open, and to those waiting for any type when the site has room again."
      />
      <div>
        <span className="label">When a slot frees up</span>
        <div style={{ marginTop: 8 }}>
          <Choice
            label="When a slot frees up"
            value={form.waitlistMode}
            onPick={(waitlistMode) => setForm((f) => ({ ...f, waitlistMode }))}
            options={[
              ['first', 'First come, first served'],
              ['queue', 'Queue'],
            ]}
          />
        </div>
        <p className="muted small" style={{ marginTop: 8 }}>
          {form.waitlistMode === 'queue'
            ? 'The first in line gets an email, and the slot is held for them for the time below. If they do not request in time, it goes to the next person.'
            : 'Everyone waiting for that type gets an email at once, and whoever requests first gets the slot.'}{' '}
          Visitors can join the waitlist of a full type from your page.
        </p>
      </div>
      {form.waitlistMode === 'queue' && (
        <Field
          label="Hold a slot for"
          hint="Hours, from 1 to 168 (a week). During that time the slot shows as full to everyone else."
        >
          <input
            className="input"
            style={{ maxWidth: 160 }}
            value={form.turnHours || ''}
            onChange={(e) => setForm((f) => ({ ...f, turnHours: wholeNumber(e.target.value, 168) || 24 }))}
            inputMode="numeric"
            placeholder="24"
          />
        </Field>
      )}
      <div>
        <span className="label">Waitlist</span>
        {!site.waitlist && (
          <p className="muted small" style={{ marginTop: 4 }}>
            Connect email under Connections first. Visitors can then leave their address while you are closed or full,
            and get told when you open again.
          </p>
        )}
        {site.waitlist && entries?.length === 0 && (
          <p className="muted small" style={{ marginTop: 4 }}>
            Nobody yet. While you are closed or full, your page offers visitors to leave their email address.
          </p>
        )}
        {site.waitlist && entries && entries.length > 0 && (
          <>
            <p className="muted small" style={{ margin: '4px 0 6px' }}>
              {entries.length} {entries.length === 1 ? 'person is' : 'people are'} waiting. Those waiting for any type
              stay until they leave with the link in each email; those waiting for one type come off once they had their
              chance.
            </p>
            {shown.map((entry) => (
              <div key={entry.id} className="line-item">
                <div className="grow">
                  <strong className="clamp1" style={{ fontWeight: 600 }}>
                    {entry.email}
                  </strong>
                  <div className="muted small">
                    {entry.typeId ? `Waits for ${entry.typeName || 'a removed type'}` : 'Any type'} · joined{' '}
                    {formatDate(entry.createdAt)}
                    {entry.notifiedAt && !entry.turnUntil && ` · last emailed ${formatDate(entry.notifiedAt)}`}
                  </div>
                  {entry.turnUntil && (
                    <span className="chip" style={{ marginTop: 4 }}>
                      Slot held until {formatDateTime(entry.turnUntil)}
                    </span>
                  )}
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
