import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import type { AddExtraInput } from '../../../../shared/schemas/extras'
import type { CommissionDetail } from '../../../../shared/types'
import { api } from '../../../api'
import { queries } from '../../../api/queries'
import { useSaveCommission } from '../../../api/save'
import { firstError, moneyText } from '../../../forms'
import { Button, Dropdown, Field, FormError, Modal, Switch } from '../../../ui'

const schema = z
  .object({
    /** 0 for one that is not on the list. */
    addonId: z.number(),
    qty: z.number(),
    name: z.string().trim(),
    amount: moneyText(),
    tell: z.boolean(),
  })
  .refine((form) => form.addonId > 0 || form.name !== '', { message: 'Give the extra a name.', path: ['name'] })

interface Props {
  data: CommissionDetail
  currency: string
  onClose: () => void
}

/** The dialog for adding an extra to a commission. */
export function AddExtra({ data, currency, onClose }: Props) {
  const { data: offers = [] } = useQuery(queries.fittingExtras(data.id))
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { addonId: 0, qty: 1, name: '', amount: '', tell: true },
  })

  const add = useSaveCommission(data.id, {
    save: (input: AddExtraInput) => api.addExtra(data.id, input),
    done: 'Extra added',
    onSaved: onClose,
    showsOwnError: true,
  })

  const chosen = offers.find((offer) => offer.id === form.watch('addonId'))

  return (
    <Modal title="Add an extra" onClose={onClose}>
      <form
        className="stack"
        onSubmit={form.handleSubmit((values) => add.mutate({ ...values, addonId: values.addonId || null }))}
      >
        <div className="form-grid">
          <Field label="Extra" className={chosen?.multiple ? '' : 'full'}>
            <Controller
              control={form.control}
              name="addonId"
              render={({ field }) => (
                <Dropdown
                  variant="field"
                  label="Extra"
                  value={field.value}
                  options={[
                    ...offers.map((offer) => ({ value: offer.id, name: offer.name })),
                    { value: 0, name: 'Something else' },
                  ]}
                  onPick={field.onChange}
                />
              )}
            />
          </Field>
          {chosen?.multiple && (
            <Field label="How many">
              <Controller
                control={form.control}
                name="qty"
                render={({ field }) => (
                  <Dropdown
                    variant="field"
                    label="How many"
                    value={field.value}
                    options={Array.from({ length: 10 }, (_, i) => ({ value: i + 1, name: String(i + 1) }))}
                    onPick={field.onChange}
                  />
                )}
              />
            </Field>
          )}
          {!chosen && (
            <>
              <Field label="Name">
                <input
                  className="input"
                  {...form.register('name')}
                  maxLength={80}
                  placeholder="e.g. More detailed background"
                />
              </Field>
              <Field label={`Price (${currency})`}>
                <input className="input" {...form.register('amount')} inputMode="decimal" placeholder="0" />
              </Field>
            </>
          )}
        </div>
        <Controller
          control={form.control}
          name="tell"
          render={({ field }) => (
            <Switch
              checked={field.value}
              onChange={field.onChange}
              title="Email the client about it"
              description="Only if emails to clients are switched on in Settings."
            />
          )}
        />
        <FormError message={firstError(form.formState.errors, add.error)} />
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={add.isPending}>
            Add extra
          </Button>
        </div>
      </form>
    </Modal>
  )
}
