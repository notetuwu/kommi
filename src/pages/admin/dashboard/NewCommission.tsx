import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import { newCommissionSchema } from '../../../../shared/schemas/commission'
import { api } from '../../../api'
import { useSave } from '../../../api/save'
import { firstError, optionalDate, optionalMoneyText } from '../../../forms'
import { fromCents } from '../../../lib'
import { useSite } from '../../../site'
import { Button, Dropdown, Field, FormError, Modal } from '../../../ui'

const { clientName, clientContact, typeName, title } = newCommissionSchema.shape
const schema = z.object({
  clientName,
  clientContact,
  typeName,
  title,
  price: optionalMoneyText(),
  dueDate: optionalDate,
})

/** Adds a commission that was agreed somewhere else. */
export function NewCommission({ onClose }: { onClose: () => void }) {
  const { site, reload } = useSite()
  const navigate = useNavigate()
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { clientName: '', clientContact: '', typeName: '', title: '', price: '', dueDate: '' },
  })

  const create = useSave({
    showsOwnError: true,
    save: api.createCommission,
    onSaved: (created) => {
      void reload()
      navigate(`/admin/c/${created.id}`)
    },
  })

  /** Picking a type fills in its price, unless one was typed already. */
  const fillPrice = (name: string) => {
    const type = site.types.find((t) => t.name === name)
    if (type && !type.onRequest && !form.getValues('price')) form.setValue('price', fromCents(type.price))
  }

  return (
    <Modal title="New commission" onClose={onClose}>
      <form className="stack" onSubmit={form.handleSubmit((values) => create.mutate({ ...values, status: 'queued' }))}>
        <p className="muted small">For commissions agreed somewhere else, like DMs. It goes straight into the queue.</p>
        <div className="form-grid">
          <Field label="Client name">
            <input className="input" {...form.register('clientName')} required maxLength={80} autoFocus />
          </Field>
          <Field label="Contact" optional>
            <input className="input" {...form.register('clientContact')} maxLength={160} />
          </Field>
          <Field label="Type">
            <Controller
              control={form.control}
              name="typeName"
              render={({ field }) => (
                <Dropdown
                  variant="field"
                  label="Type"
                  value={field.value ?? ''}
                  options={[{ value: '', name: 'Custom' }, ...site.types.map((t) => ({ value: t.name, name: t.name }))]}
                  onPick={(name) => {
                    field.onChange(name)
                    fillPrice(name)
                  }}
                />
              )}
            />
          </Field>
          <Field label={`Price (${site.settings.currency})`} optional>
            <input className="input" {...form.register('price')} inputMode="decimal" placeholder="0" />
          </Field>
          <Field label="Title" optional className="full">
            <input className="input" {...form.register('title')} maxLength={120} placeholder="e.g. Portrait of Mochi" />
          </Field>
          <Field label="Due date" optional>
            <input className="input" type="date" {...form.register('dueDate')} />
          </Field>
        </div>
        <FormError message={firstError(form.formState.errors, create.error)} />
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={create.isPending}>
            Create
          </Button>
        </div>
      </form>
    </Modal>
  )
}
