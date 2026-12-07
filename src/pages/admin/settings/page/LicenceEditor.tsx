import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import type { Licence } from '../../../../../shared/types'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { firstError } from '../../../../forms'
import { fromCents, toCents } from '../../../../lib'
import { useSite } from '../../../../site'
import { Button, Field, FormError, Modal, Switch } from '../../../../ui'
import { Choice } from '../LookParts'

const schema = z.object({
  name: z.string().trim().min(1, 'Give the licence a name.'),
  body: z.string().trim().min(1, 'Write what the client may do.'),
})

/** The words go through the form; the price and whether clients choose it are kept beside it. */
export type Draft = z.input<typeof schema> & Partial<Pick<Licence, 'price' | 'percent' | 'offered'>>

interface EditorProps {
  licence: Licence | null
  start: Draft
  onClose: () => void
}

/** The dialog for writing or changing usage rights: the words, and whether clients choose them and at what price. */
export function LicenceEditor({ licence, start, onClose }: EditorProps) {
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { name: start.name, body: start.body } })
  const { currency } = useSite().site.settings
  const [share, setShare] = useState(!!start.percent)
  const [amount, setAmount] = useState(start.percent ? String(start.percent) : fromCents(start.price || null))
  const [offered, setOffered] = useState(start.offered ?? false)
  const save = useSave({
    save: (words: z.input<typeof schema>) => {
      const cost = share
        ? { price: 0, percent: Math.round(Number(amount) || 0) }
        : { price: toCents(amount || '0') ?? 0, percent: 0 }
      const input = { ...words, ...cost, offered }

      return licence ? api.updateLicence(licence.id, input) : api.createLicence(input)
    },
    stores: queries.licences(),
    done: licence ? 'Licence updated' : 'Licence added',
    onSaved: onClose,
    showsOwnError: true,
  })

  return (
    <Modal title={licence ? 'Edit licence' : 'New licence'} onClose={onClose}>
      <form className="stack" onSubmit={form.handleSubmit((values) => save.mutate(values))}>
        <Field label="Name">
          <input className="input" {...form.register('name')} maxLength={80} placeholder="e.g. Personal use" />
        </Field>
        <Field
          label="What the client may and may not do"
          hint={licence ? 'Commissions that already have this licence keep the text they were given.' : undefined}
        >
          <textarea className="input" {...form.register('body')} maxLength={3000} rows={8} />
        </Field>
        <Switch
          checked={offered}
          onChange={setOffered}
          title="Clients choose it when requesting"
          description="It is listed on the request form with what it costs. Without this, only you give it out."
        />
        {offered && (
          <div className="field">
            <span className="label">
              Costs extra
              <span className="optional">Optional</span>
            </span>
            <div className="price-kind">
              <input
                className="input"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                inputMode="decimal"
                placeholder="0"
                aria-label="What it costs extra"
              />
              <Choice
                label="How it is priced"
                value={share ? 'share' : 'fixed'}
                onPick={(kind) => setShare(kind === 'share')}
                options={[
                  ['fixed', currency],
                  ['share', '% of the price'],
                ]}
              />
            </div>
            <span className="hint">Empty or 0: it is included in the price.</span>
          </div>
        )}
        <FormError message={firstError(form.formState.errors, save.error)} />
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={save.isPending}>
            {licence ? 'Save' : 'Add licence'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
