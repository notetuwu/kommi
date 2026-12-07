import { zodResolver } from '@hookform/resolvers/zod'
import { ExternalLink, Save, UserRound } from 'lucide-react'
import { useForm } from 'react-hook-form'
import type { EditCommissionInput } from '../../../../shared/schemas/commission'
import type { CommissionDetail } from '../../../../shared/types'
import { api } from '../../../api'
import { queries } from '../../../api/queries'
import { useSaveCommission } from '../../../api/save'
import { firstError } from '../../../forms'
import { useSite } from '../../../site'
import { Button, Field, FormError } from '../../../ui'
import { detailsSchema, hostOf, linksIn, toForm } from './details'

/** The editable facts about a commission: who, what, price and notes. */
export function DetailsForm({ data }: { data: CommissionDetail }) {
  const { site } = useSite()
  const { currency } = site.settings
  const form = useForm({
    resolver: zodResolver(detailsSchema),
    // News from the server fills the boxes, but never one that is being edited.
    values: toForm(data),
    resetOptions: { keepDirtyValues: true },
  })

  const save = useSaveCommission(data.id, {
    save: (input: EditCommissionInput) => api.updateCommission(data.id, input),
    // The home page shows the queue.
    refreshes: [queries.site()],
    done: 'Saved',
    onSaved: (next) => form.reset(toForm(next)),
    showsOwnError: true,
  })

  const dirty = form.formState.isDirty
  const refLinks = linksIn(form.watch('refs') ?? '')
  const error = firstError(form.formState.errors, save.error)

  return (
    <form className="card pad" onSubmit={form.handleSubmit((values) => save.mutate(values))}>
      <div className="card-head">
        <h3>
          <UserRound /> Details
        </h3>
        <Button type="submit" size="sm" loading={save.isPending} disabled={!dirty}>
          {!save.isPending && <Save />}
          {dirty ? 'Save changes' : 'Saved'}
        </Button>
      </div>
      <div className="form-grid">
        <Field label="Title" className="full">
          <input className="input" {...form.register('title')} required maxLength={120} />
        </Field>
        <Field label="Client">
          <input className="input" {...form.register('clientName')} required maxLength={80} />
        </Field>
        <Field label="Contact">
          <input className="input" {...form.register('clientContact')} maxLength={160} />
        </Field>
        <Field label="Type">
          <input
            className="input"
            {...form.register('typeName')}
            maxLength={80}
            list="type-names"
            placeholder="Custom"
          />
          <datalist id="type-names">
            {site.types.map((t) => (
              <option key={t.id} value={t.name} />
            ))}
          </datalist>
        </Field>
        <Field label={`Agreed price (${currency})`}>
          <input className="input" {...form.register('price')} inputMode="decimal" placeholder="Not set" />
        </Field>
        <Field label="Due date" hint="Shown to the client as the estimated delivery.">
          <input className="input" type="date" {...form.register('dueDate')} />
        </Field>
        <div />
        <Field
          label={`Deposit (${currency})`}
          hint="Due before you start. Empty uses your standard share from Settings; 0 means none."
        >
          <input
            className="input"
            {...form.register('deposit')}
            inputMode="decimal"
            placeholder={site.settings.depositPercent ? `${site.settings.depositPercent}% of the price` : 'None'}
          />
        </Field>
        <Field
          label="Rounds of changes"
          hint="Included in the price. Empty uses your standard from Settings; 0 means not counted."
        >
          <input
            className="input"
            {...form.register('revisions')}
            inputMode="numeric"
            placeholder={site.settings.revisionRounds ? String(site.settings.revisionRounds) : 'Not counted'}
          />
        </Field>
        <Field label="What they asked for" className="full">
          <textarea className="input" {...form.register('description')} maxLength={4000} rows={5} />
        </Field>
        <Field label="Reference links" className="full">
          <textarea className="input" {...form.register('refs')} maxLength={2000} rows={2} style={{ minHeight: 64 }} />
          {refLinks.length > 0 && (
            <span className="row wrap" style={{ gap: 6 }}>
              {refLinks.map((link) => (
                <a
                  key={link}
                  className="chip"
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  style={{ textDecoration: 'none', gap: 5, display: 'inline-flex' }}
                >
                  <ExternalLink style={{ width: 12, height: 12 }} />
                  {hostOf(link)}
                </a>
              ))}
            </span>
          )}
        </Field>
        <Field label="Private notes" className="full" hint="Only you can see these.">
          <textarea className="input" {...form.register('privateNotes')} maxLength={4000} rows={3} />
        </Field>
      </div>
      {error && (
        <div style={{ marginTop: 16 }}>
          <FormError message={error} />
        </div>
      )}
    </form>
  )
}
