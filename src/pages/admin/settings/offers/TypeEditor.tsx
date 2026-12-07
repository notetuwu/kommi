import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import type { CommissionType } from '../../../../../shared/types'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { firstError, moneyText, wholeText } from '../../../../forms'
import { fromCents } from '../../../../lib'
import { Button, Field, FormError, Modal, Switch } from '../../../../ui'

/** What is typed into the dialog, and what it becomes for the server. */
const schema = z.object({
  name: z.string().trim().min(1, 'Give the type a name.'),
  description: z.string(),
  price: moneyText(),
  onRequest: z.boolean(),
  slots: wholeText(999, 'Enter the slots as a whole number, or leave the box empty for no limit.'),
  active: z.boolean(),
  ships: z.boolean(),
  fee: moneyText('Enter the shipping as a number, like 8 or 8.50.'),
})

interface Props {
  /** The type to change; null for a new one. */
  type: CommissionType | null
  currency: string
  onClose: () => void
  /** Called with all the types as they are after saving. */
  onSaved: (types: CommissionType[]) => void
}

/** The dialog for adding or changing a commission type. */
export function TypeEditor({ type, currency, onClose, onSaved }: Props) {
  const save = useSave({
    save: ({ ships, fee, ...rest }: z.output<typeof schema>) => {
      const input = { ...rest, shipping: ships ? fee : null }
      return type ? api.updateType(type.id, input) : api.createType(input)
    },
    stores: queries.types(),
    // The public page shows these too.
    refreshes: [queries.site()],
    done: type ? 'Type updated' : 'Type added',
    onSaved,
    showsOwnError: true,
  })

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: type?.name ?? '',
      description: type?.description ?? '',
      price: type ? fromCents(type.price) : '',
      onRequest: type?.onRequest ?? false,
      slots: type?.slots == null ? '' : String(type.slots),
      active: type?.active ?? true,
      ships: type ? type.shipping !== null : false,
      fee: type?.shipping ? fromCents(type.shipping) : '',
    },
  })

  return (
    <Modal title={type ? 'Edit type' : 'New commission type'} onClose={onClose}>
      <form className="stack" onSubmit={form.handleSubmit((values) => save.mutate(values))}>
        <div className="form-grid">
          <Field label="Name" className="full">
            <input className="input" {...form.register('name')} maxLength={80} autoFocus placeholder="e.g. Half body" />
          </Field>
          <Field label={`Starting price (${currency})`}>
            {form.watch('onRequest') ? (
              <input
                className="input"
                value="On request"
                disabled
                aria-label="Starting price"
                style={{ opacity: 0.6 }}
              />
            ) : (
              <input className="input" {...form.register('price')} inputMode="decimal" placeholder="0" />
            )}
          </Field>
          <Field label="Slots" optional hint="How many you take at once.">
            <input className="input" {...form.register('slots')} inputMode="numeric" placeholder="No limit" />
          </Field>
          <Field label="Description" optional className="full">
            <textarea className="input" data-emotes {...form.register('description')} maxLength={400} rows={3} />
          </Field>
        </div>
        {!type && <p className="muted small">Next you get its page, for examples, questions and extras of its own.</p>}
        <Controller
          control={form.control}
          name="onRequest"
          render={({ field }) => (
            <Switch
              checked={field.value}
              onChange={field.onChange}
              title="Price on request"
              description="No price is shown. You talk it through with each client and set the price on their commission."
            />
          )}
        />
        <Controller
          control={form.control}
          name="ships"
          render={({ field }) => (
            <Switch
              checked={field.value}
              onChange={field.onChange}
              title="Ships a physical item"
              description="The request form asks for an address, and the shipping below is added to the price."
            />
          )}
        />
        {form.watch('ships') && (
          <Field label={`Shipping (${currency})`}>
            <input
              className="input"
              style={{ maxWidth: 160 }}
              {...form.register('fee')}
              inputMode="decimal"
              placeholder="0"
            />
          </Field>
        )}
        <Controller
          control={form.control}
          name="active"
          render={({ field }) => (
            <Switch
              checked={field.value}
              onChange={field.onChange}
              title="Offered right now"
              description="Turn off to hide it from the site without deleting it."
            />
          )}
        />
        <FormError message={firstError(form.formState.errors, save.error)} />
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={save.isPending}>
            {type ? 'Save' : 'Add type'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
