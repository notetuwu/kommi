import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, ReceiptText, Trash2, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { type PaymentInput, paymentSchema } from '../../../../shared/schemas/commission'
import type { CommissionDetail } from '../../../../shared/types'
import { api } from '../../../api'
import { useSaveCommission } from '../../../api/save'
import { firstError, moneyText } from '../../../forms'
import { formatDate, fromCents, money, owed, today } from '../../../lib'
import { ask, Button, Dropdown, Field, FormError, PayBar } from '../../../ui'

const METHODS = ['PayPal', 'Ko-fi', 'Bank transfer', 'Cash', 'Other']

const AMOUNT = 'Enter the amount as a number, like 25 or 25.50.'
const schema = paymentSchema.extend({ amount: moneyText(AMOUNT).pipe(z.number().positive(AMOUNT)) })

export function Payments({ data, currency }: { data: CommissionDetail; currency: string }) {
  const add = useSaveCommission(data.id, {
    save: (input: PaymentInput) => api.addPayment(data.id, input),
    done: 'Payment recorded',
    onSaved: () => setAdding(false),
    showsOwnError: true,
  })

  const remove = useSaveCommission(data.id, {
    save: (paymentId: number) => api.deletePayment(data.id, paymentId),
    done: 'Payment removed',
  })

  const blank = { amount: '', method: METHODS[0], paidAt: today(), note: '' }
  const [adding, setAdding] = useState(false)
  const form = useForm({ resolver: zodResolver(schema), defaultValues: blank })
  const remaining = owed(data)

  const submit = form.handleSubmit((values) => add.mutate(values))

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
              form.reset({ ...blank, amount: remaining ? fromCents(remaining) : '' })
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
            {data.paid > 0 &&
              data.paid < data.deposit &&
              `, ${money(data.deposit - data.paid, currency)} still missing`}
          </span>
        </p>
      )}

      {adding && (
        <form className="stack" onSubmit={submit} style={{ marginTop: 16 }}>
          <div className="form-grid">
            <Field label={`Amount (${currency})`}>
              <input className="input" {...form.register('amount')} inputMode="decimal" autoFocus required />
            </Field>
            <Field label="Date">
              <input className="input" type="date" {...form.register('paidAt')} required />
            </Field>
            <Field label="Method">
              <Controller
                control={form.control}
                name="method"
                render={({ field }) => (
                  <Dropdown
                    variant="field"
                    label="Method"
                    value={field.value ?? ''}
                    options={METHODS.map((m) => ({ value: m, name: m }))}
                    onPick={field.onChange}
                  />
                )}
              />
            </Field>
            <Field label="Note" optional>
              <input className="input" {...form.register('note')} maxLength={200} placeholder="e.g. 50% deposit" />
            </Field>
          </div>
          <FormError message={firstError(form.formState.errors, add.error)} />
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <Button variant="ghost" size="sm" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={add.isPending}>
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
            <a
              className="btn ghost sm icon"
              style={{ opacity: 1 }}
              href={`/track/${data.code}/receipt/${p.id}`}
              target="_blank"
              rel="noreferrer"
              aria-label="Open the receipt"
              title="Open the receipt the client sees"
            >
              <ReceiptText />
            </a>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Delete payment"
              onClick={async () => {
                if (await ask(`Remove the ${money(p.amount, currency)} payment?`)) {
                  remove.mutate(p.id)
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
