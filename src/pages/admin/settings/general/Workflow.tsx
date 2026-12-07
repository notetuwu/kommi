import { useQuery } from '@tanstack/react-query'
import { Handshake, Save } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { Button, Field, Switch } from '../../../../ui'
import type { LookProps } from '../look/Appearance'
import { wholeNumber } from './Slots'

/** The standard deal: the deposit, the rounds of changes, and what goes on receipts. */
export function WorkflowCard({ form, setForm }: LookProps) {
  const receipt = useQuery(queries.receiptNote())
  const receiptForm = useForm({ values: { note: receipt.data?.note ?? '' }, resetOptions: { keepDirtyValues: true } })
  const save = useSave({
    save: api.saveReceiptNote,
    stores: queries.receiptNote(),
    done: 'Receipt lines saved',
    onSaved: (saved) => receiptForm.reset(saved),
  })

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <Handshake /> Deposit, changes and receipts
        </h3>
      </div>
      <div className="form-grid">
        <Field
          label="Deposit before you start (%)"
          hint="Share of the price shown as due on the tracking page once you accept a request. Each commission can have its own amount."
        >
          <input
            className="input"
            value={form.depositPercent || ''}
            onChange={(e) => setForm((f) => ({ ...f, depositPercent: wholeNumber(e.target.value, 100) }))}
            inputMode="numeric"
            placeholder="No deposit"
          />
        </Field>
        <Field
          label="Rounds of changes included"
          hint="Counted each time a client answers an update with &quot;Ask for changes&quot;. They can still ask after that; the page then says more may cost extra."
        >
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
        <textarea className="input" {...receiptForm.register('note')} maxLength={600} rows={3} />
      </Field>
      {receiptForm.formState.isDirty && (
        <div>
          <Button
            size="sm"
            loading={save.isPending}
            onClick={receiptForm.handleSubmit(({ note }) => save.mutate(note))}
          >
            {!save.isPending && <Save />}
            Save receipt lines
          </Button>
        </div>
      )}
      <Switch
        checked={form.tips}
        onChange={(tips) => setForm((f) => ({ ...f, tips }))}
        title="Clients can add a tip"
        description="When they pay by card or PayPal on their tracking page. A tip is listed with the extras of the commission."
      />
      <Switch
        checked={form.otherWays}
        onChange={(otherWays) => setForm((f) => ({ ...f, otherWays }))}
        title="Offer to find another way to pay"
        description="Under the ways to pay on the tracking page: a line asking clients to write to you if none of them work for them, such as where PayPal or their card is not accepted. Needs a contact address."
      />
    </div>
  )
}
