import { Check, EyeOff, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { Review, Showcase } from '../../../../shared/types'
import { api } from '../../../api'
import { StarInput, Stars } from '../../../images'
import { formatDate } from '../../../lib'
import { Button, Field, FormError, Modal } from '../../../ui'

/** Runs a change and shows the fresh data. */
export type Run = (action: () => Promise<Showcase>, done?: string) => Promise<boolean>
export function ReviewRow({ review, run }: { review: Review; run: Run }) {
  return (
    <div className="line-item" style={{ alignItems: 'flex-start' }}>
      <div className="grow">
        <div className="row wrap" style={{ gap: 8 }}>
          <strong>{review.author}</strong>
          <Stars rating={review.rating} />
          {review.fromClient && <span className="chip">From a client</span>}
        </div>
        <div className="prewrap" style={{ margin: '4px 0' }}>
          {review.body}
        </div>
        <div className="muted small">{formatDate(review.createdAt)}</div>
      </div>
      {review.approved ? (
        <Button variant="ghost" size="sm" onClick={() => void run(() => api.approveReview(review.id, false), 'Review hidden')}>
          <EyeOff />
          Hide
        </Button>
      ) : (
        <Button size="sm" onClick={() => void run(() => api.approveReview(review.id, true), 'Review published')}>
          <Check />
          Approve
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon"
        style={{ opacity: 1 }}
        aria-label="Delete review"
        onClick={() => {
          if (window.confirm('Delete this review for good?')) void run(() => api.deleteReview(review.id), 'Review deleted')
        }}
      >
        <Trash2 />
      </Button>
    </div>
  )
}

export function ReviewEditor({ onClose, onSave }: { onClose: () => void; onSave: (input: { author: string; body: string; rating: number }) => Promise<boolean> }) {
  const [form, setForm] = useState({ author: '', body: '', rating: 5 })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.author.trim() || !form.body.trim()) return setError('Add a name and the review text.')
    setBusy(true)
    await onSave(form)
    setBusy(false)
  }

  return (
    <Modal title="Add a review" onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <p className="muted small">For feedback you received somewhere else, like a DM. Only add reviews people really gave you.</p>
        <Field label="From">
          <input className="input" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} maxLength={60} autoFocus placeholder="Name or handle" />
        </Field>
        <div className="field">
          <span className="label">Rating</span>
          <StarInput value={form.rating} onChange={(rating) => setForm({ ...form, rating })} />
        </div>
        <Field label="What they said">
          <textarea className="input" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} maxLength={800} rows={4} />
        </Field>
        <FormError message={error} />
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            Add review
          </Button>
        </div>
      </form>
    </Modal>
  )
}
