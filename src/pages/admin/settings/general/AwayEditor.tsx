import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import type { AwayInput } from '../../../../../shared/schemas/away'
import { ACTIVE, addDays, awayDays } from '../../../../../shared/types'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { formatDate, today } from '../../../../lib'
import { Button, Checkbox, Field, FormError, Modal, Switch } from '../../../../ui'

/** The dialog for planning time off. It shows which due dates move before anything is changed. */
export function AwayEditor({ onClose }: { onClose: () => void }) {
  const { data } = useQuery(queries.overview())
  const me = useQuery(queries.me()).data
  const [form, setForm] = useState({ from: today(), to: addDays(today(), 6), message: '', requests: true, tell: false })
  /** Commissions whose date should stay. Everything else in the list moves. */
  const [keep, setKeep] = useState<number[]>([])
  const save = useSave({
    save: (input: AwayInput) => api.startAway(input),
    refreshes: [queries.site(), queries.overview()],
    done: 'Time off planned',
    onSaved: onClose,
    showsOwnError: true,
  })

  const valid = !!form.from && form.to >= form.from
  const days = valid ? awayDays(form) : 0
  const due = (data?.commissions ?? [])
    .filter((c) => valid && ACTIVE.includes(c.status) && c.dueDate !== null && c.dueDate >= form.from)
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))
  const shift = due.map((c) => c.id).filter((id) => !keep.includes(id))

  return (
    <Modal title="Plan time off" onClose={onClose}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          save.mutate({ ...form, shift })
        }}
      >
        <div className="form-grid">
          <Field label="First day">
            <input
              className="input"
              type="date"
              value={form.from}
              onChange={(e) => setForm({ ...form, from: e.target.value })}
              required
            />
          </Field>
          <Field label="Last day">
            <input
              className="input"
              type="date"
              min={form.from}
              value={form.to}
              onChange={(e) => setForm({ ...form, to: e.target.value })}
              required
            />
          </Field>
          <Field label="Message" optional className="full" hint="Shown on your site and on tracking pages.">
            <input
              className="input"
              data-emotes
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              maxLength={500}
              placeholder="e.g. I will answer when I am back."
            />
          </Field>
        </div>
        <Switch
          checked={form.requests}
          onChange={(requests) => setForm({ ...form, requests })}
          title="Keep taking requests"
          description="When off, nobody can send a request from the first day to the last."
        />
        {due.length > 0 && (
          <div>
            <span className="label">
              Due dates to move by {days} {days === 1 ? 'day' : 'days'}
            </span>
            {due.map((c) => (
              <label key={c.id} className="line-item" style={{ cursor: 'pointer' }}>
                <Checkbox
                  checked={!keep.includes(c.id)}
                  onChange={(e) => setKeep(e.target.checked ? keep.filter((id) => id !== c.id) : [...keep, c.id])}
                />
                <span className="grow clamp1">{c.title}</span>
                <span className="muted small">
                  {formatDate(c.dueDate ?? '')}
                  {!keep.includes(c.id) && ` → ${formatDate(addDays(c.dueDate ?? '', days))}`}
                </span>
              </label>
            ))}
          </div>
        )}
        {me?.emailEnabled && (
          <Switch
            checked={form.tell}
            onChange={(tell) => setForm({ ...form, tell })}
            title="Email clients with a running commission"
            description="They get the dates, your message and their new due date. Only if emails to clients are switched on."
          />
        )}
        <FormError message={save.error?.message ?? null} />
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={save.isPending} disabled={!valid || !data}>
            Plan time off
          </Button>
        </div>
      </form>
    </Modal>
  )
}
