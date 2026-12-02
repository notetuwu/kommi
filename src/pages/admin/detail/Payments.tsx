import { Plus, ReceiptText, Trash2, Wallet } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { CommissionDetail } from '../../../../shared/types'
import { api } from '../../../api'
import { formatDate, fromCents, money, owed, toCents, today } from '../../../lib'
import { Button, Field, FormError, PayBar } from '../../../ui'
import type { Run } from './shared'

const METHODS = ['PayPal', 'Ko-fi', 'Bank transfer', 'Cash', 'Other']

export function Payments({ data, currency, run }: { data: CommissionDetail; currency: string; run: Run }) {
  const blank = { amount: '', method: METHODS[0], paidAt: today(), note: '' }
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(blank)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const remaining = owed(data)

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const amount = toCents(form.amount)
    if (!amount) return setError('Enter the amount as a number, like 25 or 25.50.')
    setBusy(true)
    setError(null)
    const ok = await run(() => api.addPayment(data.id, { ...form, amount }), 'Payment recorded')
    setBusy(false)
    if (ok) {
      setForm(blank)
      setAdding(false)
    }
  }

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <Wallet /> Payments
        </h3>
        {!adding && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setForm({ ...blank, amount: remaining ? fromCents(remaining) : '' })
              setAdding(true)
            }}
          >
            <Plus />
            Add payment
          </Button>
        )}
      </div>

      <div className="pay-summary">
        <div>
          <small>Price</small>
          <strong>{data.price === null ? '-' : money(data.price, currency)}</strong>
        </div>
        <div>
          <small>Paid</small>
          <strong>{money(data.paid, currency)}</strong>
        </div>
        <div>
          <small>Owed</small>
          <strong>{data.price === null ? '-' : money(remaining, currency)}</strong>
        </div>
      </div>
      {data.price !== null && <PayBar paid={data.paid} price={data.price} />}
      {data.deposit > 0 && data.status !== 'declined' && data.status !== 'cancelled' && (
        <p className="small" style={{ marginTop: 10 }}>
          <span className={`chip ${data.paid >= data.deposit ? '' : 'warn'}`} style={{ marginRight: 8 }}>
            {data.paid >= data.deposit ? 'Deposit paid' : 'Deposit not paid yet'}
          </span>
          <span className="muted">
            {money(data.deposit, currency)} due before you start
            {data.paid > 0 && data.paid < data.deposit && `, ${money(data.deposit - data.paid, currency)} still missing`}
          </span>
        </p>
      )}

      {adding && (
        <form className="stack" onSubmit={submit} style={{ marginTop: 16 }}>
          <div className="form-grid">
            <Field label={`Amount (${currency})`}>
              <input className="input" value={form.amount} onChange={set('amount')} inputMode="decimal" autoFocus required />
            </Field>
            <Field label="Date">
              <input className="input" type="date" value={form.paidAt} onChange={set('paidAt')} required />
            </Field>
            <Field label="Method">
              <select className="input" value={form.method} onChange={set('method')}>
                {METHODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </Field>
            <Field label="Note" optional>
              <input className="input" value={form.note} onChange={set('note')} maxLength={200} placeholder="e.g. 50% deposit" />
            </Field>
          </div>
          <FormError message={error} />
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <Button variant="ghost" size="sm" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={busy}>
              Record payment
            </Button>
          </div>
        </form>
      )}

      <div style={{ marginTop: 14 }}>
        {data.payments.length === 0 && !adding && <p className="muted small">No payments recorded yet.</p>}
        {data.payments.map((p) => (
          <div key={p.id} className="line-item">
            <div className="grow">
              <strong className="tnum">{money(p.amount, currency)}</strong>
              <div className="muted small">
                {formatDate(p.paidAt)}
                {p.method && ` · ${p.method}`}
                {p.note && ` · ${p.note}`}
              </div>
            </div>
            <a className="btn ghost sm icon" style={{ opacity: 1 }} href={`/track/${data.code}/receipt/${p.id}`} target="_blank" rel="noreferrer" aria-label="Open the receipt" title="Open the receipt the client sees">
              <ReceiptText />
            </a>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Delete payment"
              onClick={() => {
                if (window.confirm(`Remove the ${money(p.amount, currency)} payment?`)) {
                  void run(() => api.deletePayment(data.id, p.id), 'Payment removed')
                }
              }}
            >
              <Trash2 />
            </Button>
          </div>
        ))}
      </div>
    </div>
  )
}
