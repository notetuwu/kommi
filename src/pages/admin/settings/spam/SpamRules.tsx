import { ShieldCheck } from 'lucide-react'
import type { AdminSession } from '../../../../../shared/types'
import { formatDateTime } from '../../../../lib'
import { Field, Switch } from '../../../../ui'
import { wholeNumber } from '../general/Slots'
import type { LookProps } from '../look/Appearance'

/** Rules that keep fake requests from doing harm: what takes a slot, how many one person can send, and the guard. */
export function SpamRulesCard({ form, setForm, session }: LookProps & { session: AdminSession | null }) {
  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <ShieldCheck /> Keeping spam from doing harm
        </h3>
      </div>
      <p className="muted small">
        Requests that look suspicious are marked in your list of new requests, with the reason. They never take a slot,
        and one click deletes and blocks them. A form sent within three seconds of being opened is dropped outright: no
        person fills it in that fast.
      </p>

      <Switch
        checked={form.slotsOnAccept}
        onChange={(slotsOnAccept) => setForm((f) => ({ ...f, slotsOnAccept }))}
        title="A request takes a slot only once I accept it"
        description="Otherwise a request takes its slot the moment it arrives, so a handful of fake ones can make your page say Full. With this on, you may get more requests than you have slots, and pick."
      />

      <Field
        label="Unanswered requests per person"
        hint="How many requests one person can have waiting for your answer, by their contact and by their network. They are told to wait for your reply. Empty means no limit."
      >
        <input
          className="input"
          style={{ maxWidth: 160 }}
          value={form.requestLimit || ''}
          onChange={(e) => setForm((f) => ({ ...f, requestLimit: wholeNumber(e.target.value, 20) }))}
          inputMode="numeric"
          placeholder="No limit"
        />
      </Field>

      <Switch
        checked={form.autoGuard}
        onChange={(autoGuard) => setForm((f) => ({ ...f, autoGuard }))}
        title="Protect the site by itself when requests pour in"
        description="When more than ten requests arrive within an hour, requests have to be confirmed by email (if email is connected) and take no slot until you accept them, for six hours. You get a message when that starts."
      />
      {session?.guardUntil && (
        <p className="suspicious small">
          The site is protecting itself right now, until {formatDateTime(session.guardUntil)}.
        </p>
      )}
    </div>
  )
}
