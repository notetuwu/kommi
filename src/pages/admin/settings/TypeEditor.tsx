import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import type { CommissionType } from '../../../../shared/types'
import { api } from '../../../api'
import { queries } from '../../../api/queries'
import { useSave } from '../../../api/save'
import { firstError, moneyText, wholeText } from '../../../forms'
import { fromCents } from '../../../lib'
import { Button, Field, FormError, Modal, Switch } from '../../../ui'

/** What is typed into the dialog, and what it becomes for the server. */
const schema = z.object({
  name: z.string().trim().min(1, 'Give the type a name.'),
  description: z.string(),
  price: moneyText(),
  slots: wholeText(999, 'Enter the slots as a whole number, or leave the box empty for no limit.'),
  active: z.boolean(),
})

interface Props {
  /** The type to change; null for a new one. */
  type: CommissionType | null
  currency: string
  onClose: () => void
  onSaved: () => void
}

/** The dialog for adding or changing a commission type. */
export function TypeEditor({ type, currency, onClose, onSaved }: Props) {
  const save = useSave({
    save: (input: z.output<typeof schema>) => (type ? api.updateType(type.id, input) : api.createType(input)),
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
      slots: type?.slots == null ? '' : String(type.slots),
      active: type?.active ?? true,
    },
  })

  return (
    <Modal title={type ? 'Edit type' : 'New commission type'} onClose={onClose}>
      <form className="stack" onSubmit={form.handleSubmit((values) => save.mutate(values))}>
        <div className="form-grid">
          <Field label="Name">
            <input className="input" {...form.register('name')} maxLength={80} autoFocus placeholder="e.g. Half body" />
          </Field>
          <Field label={`Starting price (${currency})`}>
            <input className="input" {...form.register('price')} inputMode="decimal" placeholder="0" />
          </Field>
          <Field label="Description" optional className="full">
            <textarea className="input" data-emotes {...form.register('description')} maxLength={400} rows={3} />
          </Field>
          <Field
            label="Slots"
            optional
            className="full"
            hint="How many of this type you take at once. When they are taken the type shows as full until one is finished or declined. Empty means no limit."
          >
            <input
              className="input"
              style={{ maxWidth: 160 }}
              {...form.register('slots')}
              inputMode="numeric"
              placeholder="No limit"
            />
          </Field>
        </div>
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
