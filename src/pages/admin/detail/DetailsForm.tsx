import { ExternalLink, Save, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { CommissionDetail } from '../../../../shared/types'
import { api } from '../../../api'
import { fromCents, toCents } from '../../../lib'
import { useSite } from '../../../site'
import { Button, Field, FormError, useToast } from '../../../ui'

interface FormState {
  title: string
  clientName: string
  clientContact: string
  typeName: string
  description: string
  refs: string
  price: string
  dueDate: string
  privateNotes: string
  /** Empty follows the site's standard. */
  deposit: string
  revisions: string
}

const toForm = (c: CommissionDetail): FormState => ({
  title: c.title,
  clientName: c.clientName,
  clientContact: c.clientContact,
  typeName: c.typeName,
  description: c.description,
  refs: c.refs,
  price: fromCents(c.price),
  dueDate: c.dueDate ?? '',
  privateNotes: c.privateNotes,
  deposit: fromCents(c.depositOwn),
  revisions: c.revisionsOwn === null ? '' : String(c.revisionsOwn),
})

/** Only http(s) links are ever made clickable. */
const linksIn = (value: string): string[] => value.match(/https?:\/\/[^\s<>"']+/g) ?? []

export function hostOf(link: string): string {
  try {
    return new URL(link).hostname.replace(/^www\./, '')
  } catch {
    return 'link'
  }
}
/** The editable facts about a commission: who, what, price and notes. */
export function DetailsForm({ data, onSaved }: { data: CommissionDetail; onSaved: (next: CommissionDetail) => void }) {
  const toast = useToast()
  const { site } = useSite()
  const { currency } = site.settings
  const [form, setForm] = useState(() => toForm(data))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const dirty = JSON.stringify(form) !== JSON.stringify(toForm(data))
  const set = (key: keyof FormState) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const refLinks = linksIn(form.refs)

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const price = form.price.trim() ? toCents(form.price) : null
    if (form.price.trim() && price === null) return setError('Enter the price as a number, like 45 or 45.50.')
    const deposit = form.deposit.trim() ? toCents(form.deposit) : null
    if (form.deposit.trim() && deposit === null) return setError('Enter the deposit as a number, like 20 or 22.50.')
    const revisions = form.revisions.trim() ? Number(form.revisions) : null
    if (revisions !== null && !(Number.isInteger(revisions) && revisions >= 0 && revisions <= 20)) return setError('Enter the rounds of changes as a whole number.')
    setSaving(true)
    setError(null)
    try {
      const { price: _price, dueDate, deposit: _deposit, revisions: _revisions, ...rest } = form
      const next = await api.updateCommission(data.id, { ...rest, price, dueDate: dueDate || null, deposit, revisions })
      setForm(toForm(next))
      onSaved(next)
      toast('Saved')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="card pad" onSubmit={save}>
      <div className="card-head">
        <h3>
          <UserRound /> Details
        </h3>
        <Button type="submit" size="sm" loading={saving} disabled={!dirty}>
          {!saving && <Save />}
          {dirty ? 'Save changes' : 'Saved'}
        </Button>
      </div>
      <div className="form-grid">
        <Field label="Title" className="full">
          <input className="input" value={form.title} onChange={set('title')} required maxLength={120} />
        </Field>
        <Field label="Client">
          <input className="input" value={form.clientName} onChange={set('clientName')} required maxLength={80} />
        </Field>
        <Field label="Contact">
          <input className="input" value={form.clientContact} onChange={set('clientContact')} maxLength={160} />
        </Field>
        <Field label="Type">
          <input className="input" value={form.typeName} onChange={set('typeName')} maxLength={80} list="type-names" placeholder="Custom" />
          <datalist id="type-names">
            {site.types.map((t) => (
              <option key={t.id} value={t.name} />
            ))}
          </datalist>
        </Field>
        <Field label={`Agreed price (${currency})`}>
          <input className="input" value={form.price} onChange={set('price')} inputMode="decimal" placeholder="Not set" />
        </Field>
        <Field label="Due date" hint="Shown to the client as the estimated delivery.">
          <input className="input" type="date" value={form.dueDate} onChange={set('dueDate')} />
        </Field>
        <div />
        <Field label={`Deposit (${currency})`} hint="Due before you start. Empty uses your standard share from Settings; 0 means none.">
          <input
            className="input"
            value={form.deposit}
            onChange={set('deposit')}
            inputMode="decimal"
            placeholder={site.settings.depositPercent ? `${site.settings.depositPercent}% of the price` : 'None'}
          />
        </Field>
        <Field label="Rounds of changes" hint="Included in the price. Empty uses your standard from Settings; 0 means not counted.">
          <input
            className="input"
            value={form.revisions}
            onChange={set('revisions')}
            inputMode="numeric"
            placeholder={site.settings.revisionRounds ? String(site.settings.revisionRounds) : 'Not counted'}
          />
        </Field>
        <Field label="What they asked for" className="full">
          <textarea className="input" value={form.description} onChange={set('description')} maxLength={4000} rows={5} />
        </Field>
        <Field label="Reference links" className="full">
          <textarea className="input" value={form.refs} onChange={set('refs')} maxLength={2000} rows={2} style={{ minHeight: 64 }} />
          {refLinks.length > 0 && (
            <span className="row wrap" style={{ gap: 6 }}>
              {refLinks.map((link, i) => (
                <a key={i} className="chip" href={link} target="_blank" rel="noopener noreferrer nofollow" style={{ textDecoration: 'none', gap: 5, display: 'inline-flex' }}>
                  <ExternalLink style={{ width: 12, height: 12 }} />
                  {hostOf(link)}
                </a>
              ))}
            </span>
          )}
        </Field>
        <Field label="Private notes" className="full" hint="Only you can see these.">
          <textarea className="input" value={form.privateNotes} onChange={set('privateNotes')} maxLength={4000} rows={3} />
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
