import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import type { Addon } from '../../../../../shared/types'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { firstError, moneyText, wholeText } from '../../../../forms'
import { fromCents } from '../../../../lib'
import { Button, Field, FormError, Modal, Switch } from '../../../../ui'
import { Choice } from '../LookParts'
import { TypeChoice } from './TypeChoice'

/** What is typed into the dialog, and what it becomes for the server. */
const schema = z.object({
  name: z.string().trim().min(1, 'Give the extra a name.'),
  description: z.string(),
  prompt: z.string(),
  price: moneyText('Enter the price as a number, like 10 or 12.50.'),
  percent: wholeText(500, 'Enter the share as a whole number of percent, like 50.').transform((value) => value ?? 0),
  multiple: z.boolean(),
  active: z.boolean(),
  types: z.array(z.number()),
})

interface Props {
  /** The extra to change; null for a new one. */
  addon: Addon | null
  /** A new extra starts out for this type only; without it, for every type. */
  forType?: number
  currency: string
  onClose: () => void
  onSaved: () => void
}

/** The dialog for adding or changing a priced extra. */
export function AddonEditor({ addon, forType, currency, onClose, onSaved }: Props) {
  const save = useSave({
    save: (input: z.output<typeof schema>) => (addon ? api.updateAddon(addon.id, input) : api.createAddon(input)),
    stores: queries.addons(),
    // The public page shows these too.
    refreshes: [queries.site()],
    done: addon ? 'Extra updated' : 'Extra added',
    onSaved,
    showsOwnError: true,
  })

  /** An extra from before, with a fixed amount and a share at once, keeps both boxes. */
  const both = !!(addon?.price && addon.percent)
  const [share, setShare] = useState(!!addon?.percent && !addon.price)

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: addon?.name ?? '',
      description: addon?.description ?? '',
      prompt: addon?.prompt ?? '',
      price: addon?.price ? fromCents(addon.price) : '',
      percent: addon?.percent ? String(addon.percent) : '',
      multiple: addon?.multiple ?? false,
      active: addon?.active ?? true,
      types: addon?.types ?? (forType ? [forType] : []),
    },
  })

  return (
    <Modal title={addon ? 'Edit extra' : 'New extra'} onClose={onClose}>
      <form className="stack" onSubmit={form.handleSubmit((values) => save.mutate(values))}>
        <div className="form-grid">
          <Field label="Name" className="full">
            <input
              className="input"
              {...form.register('name')}
              maxLength={80}
              autoFocus
              placeholder="e.g. Extra character"
            />
          </Field>
          {both ? (
            <>
              <Field label={`Price (${currency})`} hint="A fixed amount on top.">
                <input className="input" {...form.register('price')} inputMode="decimal" placeholder="0" />
              </Field>
              <Field label="Share of the price (%)" hint="Added on top of the fixed amount.">
                <input className="input" {...form.register('percent')} inputMode="numeric" placeholder="0" />
              </Field>
            </>
          ) : (
            <div className="field full">
              <span className="label">Price</span>
              <div className="price-kind">
                <input
                  className="input"
                  {...form.register(share ? 'percent' : 'price')}
                  key={share ? 'percent' : 'price'}
                  inputMode={share ? 'numeric' : 'decimal'}
                  placeholder="0"
                  aria-label={share ? 'Share of the price, in percent' : `Price in ${currency}`}
                />
                <Choice
                  label="How it is priced"
                  value={share ? 'share' : 'fixed'}
                  onPick={(kind) => {
                    // Only one of the two counts, so the other is emptied.
                    form.setValue(kind === 'share' ? 'price' : 'percent', '')
                    setShare(kind === 'share')
                  }}
                  options={[
                    ['fixed', currency],
                    ['share', '% of the price'],
                  ]}
                />
              </div>
              <span className="hint">
                {share
                  ? 'A share grows with the piece, which suits things like commercial use.'
                  : 'A fixed amount on top of the price.'}
              </span>
            </div>
          )}
          <Field label="Description" optional className="full">
            <input className="input" data-emotes {...form.register('description')} maxLength={200} />
          </Field>
          <Field
            label="Ask for details"
            optional
            className="full"
            hint="A client who adds this extra gets a box to write in, under this question."
          >
            <input
              className="input"
              {...form.register('prompt')}
              maxLength={120}
              placeholder="e.g. Who are the extra characters?"
            />
          </Field>
        </div>
        <Controller
          control={form.control}
          name="multiple"
          render={({ field }) => (
            <Switch
              checked={field.value}
              onChange={field.onChange}
              title="Can be added more than once"
              description="The client picks how many, and the price counts for each."
            />
          )}
        />
        <details className="more-options" open={!!addon && (addon.types.length > 0 || !addon.active)}>
          <summary>More options</summary>
          <div className="stack">
            <Controller
              control={form.control}
              name="types"
              render={({ field }) => <TypeChoice value={field.value} onChange={field.onChange} />}
            />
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
          </div>
        </details>
        <FormError message={firstError(form.formState.errors, save.error)} />
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={save.isPending}>
            {addon ? 'Save' : 'Add extra'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
