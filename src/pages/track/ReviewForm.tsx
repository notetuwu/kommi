import { t } from '../../i18n'
import { Heart } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { api } from '../../api'
import { StarInput } from '../../images'
import { Button, Field, FormError } from '../../ui'

/** Shown once a commission is finished. The review stays hidden until the artist approves it. */
export function ReviewForm({ code, name }: { code: string; name: string }) {
  const [form, setForm] = useState({ author: name, body: '', rating: 5 })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [open, setOpen] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await api.submitReview(code, form)
      setSent(true)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (sent) {
    return (
      <div className="card pad row">
        <Heart style={{ width: 20, height: 20, color: 'var(--accent)' }} />
        <span>
          <strong>{t('track.review.thanksTitle')}</strong> {t('track.review.thanksText')}
        </span>
      </div>
    )
  }

  // One line until they choose to write a review, so the page stays short.
  if (!open) {
    return (
      <div className="card pad row between wrap">
        <span>
          <strong>{t('track.review.promptTitle')}</strong>
          <span className="muted small" style={{ display: 'block' }}>
            {t('track.review.promptText')}
          </span>
        </span>
        <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
          <Heart />
          {t('track.review.leave')}
        </Button>
      </div>
    )
  }

  return (
    <form className="card pad stack" onSubmit={submit}>
      <div>
        <h3 style={{ fontSize: '1.1rem' }}>{t('track.review.formTitle')}</h3>
        <p className="muted small" style={{ marginTop: 2 }}>
          {t('track.review.formHint')}
        </p>
      </div>
      <StarInput value={form.rating} onChange={(rating) => setForm({ ...form, rating })} />
      <Field label={t('track.review.body')}>
        <textarea className="input" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} required minLength={5} maxLength={800} rows={3} />
      </Field>
      <Field label={t('track.review.name')}>
        <input className="input" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} maxLength={60} required />
      </Field>
      <FormError message={error} />
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <Button type="submit" loading={busy}>
          {t('track.review.send')}
        </Button>
      </div>
    </form>
  )
}
