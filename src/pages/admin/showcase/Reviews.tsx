import { zodResolver } from '@hookform/resolvers/zod'
import { Check, EyeOff, Trash2 } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { newReviewSchema } from '../../../../shared/schemas/showcase'
import type { Review } from '../../../../shared/types'
import { api } from '../../../api'
import { useSaveShowcase } from '../../../api/save'
import { firstError } from '../../../forms'
import { formatDate } from '../../../lib'
import { StarInput, Stars } from '../../../pictures/images'
import { ask, Button, Field, FormError, Modal } from '../../../ui'

export function ReviewRow({ review }: { review: Review }) {
  const approve = useSaveShowcase({
    save: (approved: boolean) => api.approveReview(review.id, approved),
    done: (_data, approved) => (approved ? 'Review published' : 'Review hidden'),
  })

  const remove = useSaveShowcase({ save: () => api.deleteReview(review.id), done: 'Review deleted' })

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
        <Button variant="ghost" size="sm" onClick={() => approve.mutate(false)}>
          <EyeOff />
          Hide
        </Button>
      ) : (
        <Button size="sm" onClick={() => approve.mutate(true)}>
          <Check />
          Approve
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon"
        style={{ opacity: 1 }}
        aria-label="Delete review"
        onClick={async () => {
          if (await ask('Delete this review for good?')) remove.mutate()
        }}
      >
        <Trash2 />
      </Button>
    </div>
  )
}

/** The dialog for adding a review that was received somewhere else. */
export function ReviewEditor({ onClose }: { onClose: () => void }) {
  const add = useSaveShowcase({ save: api.addReview, done: 'Review added', onSaved: onClose, showsOwnError: true })
  const form = useForm({
    resolver: zodResolver(newReviewSchema),
    defaultValues: { author: '', body: '', rating: 5 },
  })

  return (
    <Modal title="Add a review" onClose={onClose}>
      <form className="stack" onSubmit={form.handleSubmit((values) => add.mutate(values))}>
        <p className="muted small">
          For feedback you received somewhere else, like a DM. Only add reviews people really gave you.
        </p>
        <Field label="From">
          <input className="input" {...form.register('author')} maxLength={60} autoFocus placeholder="Name or handle" />
        </Field>
        <div className="field">
          <span className="label">Rating</span>
          <Controller
            control={form.control}
            name="rating"
            render={({ field }) => <StarInput value={Number(field.value)} onChange={field.onChange} />}
          />
        </div>
        <Field label="What they said">
          <textarea className="input" data-emotes {...form.register('body')} maxLength={800} rows={4} />
        </Field>
        <FormError message={firstError(form.formState.errors, add.error)} />
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={add.isPending}>
            Add review
          </Button>
        </div>
      </form>
    </Modal>
  )
}
