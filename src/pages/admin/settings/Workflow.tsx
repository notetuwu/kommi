import { Handshake, Save } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../../../api'
import { Button, Field, useToast } from '../../../ui'
import type { LookProps } from './Appearance'
import { wholeNumber } from './Slots'

/** The standard deal: the deposit, the rounds of changes, and what goes on receipts. */
export function WorkflowCard({ form, setForm }: LookProps) {
  const toast = useToast()
  const [note, setNote] = useState('')
  const [saved, setSaved] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api
      .receiptNote()
      .then((r) => {
        setNote(r.note)
        setSaved(r.note)
      })
      .catch((err: Error) => toast(err.message, 'error'))
  }, [toast])

  const saveNote = async () => {
    setBusy(true)
    try {
      const result = await api.saveReceiptNote(note)
      setNote(result.note)
      setSaved(result.note)
      toast('Receipt lines saved')
    } catch (err) {
      toast((err as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <Handshake /> Deposit, changes and receipts
        </h3>
      </div>
      <div className="form-grid">
        <Field label="Deposit before you start (%)" hint="Share of the price shown as due on the tracking page once you accept a request. Each commission can have its own amount.">
          <input
            className="input"
            value={form.depositPercent || ''}
            onChange={(e) => setForm((f) => ({ ...f, depositPercent: wholeNumber(e.target.value, 100) }))}
            inputMode="numeric"
            placeholder="No deposit"
          />
        </Field>
        <Field label="Rounds of changes included" hint="Counted each time a client answers an update with &quot;Ask for changes&quot;. They can still ask after that; the page then says more may cost extra.">
          <input
            className="input"
            value={form.revisionRounds || ''}
            onChange={(e) => setForm((f) => ({ ...f, revisionRounds: wholeNumber(e.target.value, 20) }))}
            inputMode="numeric"
            placeholder="Not counted"
          />
        </Field>
      </div>
      <Field
        label="Your lines on receipts"
        optional
        hint="Clients can open a receipt for every payment from their tracking page. Add what your tax rules ask for: your full name and address, a tax number, a small-business note. Only people with a tracking link see it."
      >
        <textarea className="input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={600} rows={3} />
      </Field>
      {note !== saved && (
        <div>
          <Button size="sm" loading={busy} onClick={() => void saveNote()}>
            {!busy && <Save />}
            Save receipt lines
          </Button>
        </div>
      )}
    </div>
  )
}
