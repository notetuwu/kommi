import { Brush, Save, UserRound } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import type { SiteSettings } from '../../../../shared/types'
import { ACCENTS, CURRENCIES } from '../../../options'
import { useSite } from '../../../site'
import { Button, Field } from '../../../ui'

interface Props {
  form: SiteSettings
  setForm: Dispatch<SetStateAction<SiteSettings>>
  saving: boolean
  dirty: boolean
  onSave: () => void
}

/** What visitors see: name, texts, currency and colour. */
export function PageForm({ form, setForm, saving, dirty, onSave }: Props) {
  const { site } = useSite()
  const set = (key: keyof SiteSettings) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))
  return (
    <form
      className="card pad"
      onSubmit={(e) => {
        e.preventDefault()
        onSave()
      }}
    >
      <div className="card-head">
        <h3>
          <UserRound /> Your page
        </h3>
        <Button type="submit" size="sm" loading={saving} disabled={!dirty}>
          {!saving && <Save />}
          {dirty ? 'Save changes' : 'Saved'}
        </Button>
      </div>
      <div className="form-grid">
        <Field label="Artist name">
          <input className="input" value={form.artistName} onChange={set('artistName')} required maxLength={60} />
        </Field>
        <Field label="Contact" hint="Shown in the footer and on tracking pages.">
          <input className="input" value={form.contact} onChange={set('contact')} maxLength={200} placeholder="@handle or email" />
        </Field>
        <Field label="Tagline" className="full">
          <input className="input" value={form.tagline} onChange={set('tagline')} maxLength={160} />
        </Field>
        <Field label="About you" optional className="full">
          <textarea className="input" value={form.bio} onChange={set('bio')} maxLength={2000} rows={3} />
        </Field>
        <Field label="Terms" optional className="full" hint="Payment rules, what you will and won't draw, usage rights, turnaround...">
          <textarea className="input" value={form.terms} onChange={set('terms')} maxLength={6000} rows={5} />
        </Field>
        <Field
          label="Watermark text"
          optional
          className="full"
          hint="Stamped across preview images you attach to updates, when you leave the watermark switch on. Empty uses your artist name."
        >
          <input className="input" value={form.watermarkText} onChange={set('watermarkText')} maxLength={40} placeholder={form.artistName} />
        </Field>
        <Field
          label="PayPal.me username"
          optional
          className="full"
          hint={
            site.paypalClientId
              ? 'Not needed right now: PayPal payments are connected (below), so clients pay on their tracking page and payments record themselves.'
              : "Adds a pay button to each client's tracking page, with the amount they still owe filled in. You still record the payment here once it arrives."
          }
        >
          <input className="input" value={form.paypalMe} onChange={set('paypalMe')} maxLength={80} placeholder="e.g. yourname (from paypal.me/yourname)" />
        </Field>
        <Field label="Currency">
          <select className="input" value={form.currency} onChange={set('currency')}>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <div className="field">
          <span className="label">
            <span className="row" style={{ gap: 6 }}>
              <Brush style={{ width: 14, height: 14 }} /> Accent colour
            </span>
          </span>
          <div className="color-field">
            <input type="color" value={form.accent} onChange={set('accent')} aria-label="Custom accent colour" />
            <div className="swatches">
              {ACCENTS.map((color) => (
                <button
                  key={color}
                  type="button"
                  className="swatch"
                  style={{ background: color }}
                  aria-label={`Use ${color}`}
                  aria-pressed={form.accent.toLowerCase() === color}
                  onClick={() => setForm((f) => ({ ...f, accent: color }))}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </form>
  )
}
