import { zodResolver } from '@hookform/resolvers/zod'
import { Heart } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { type ClientReviewInput, clientReviewSchema } from '../../../shared/schemas/showcase'
import { api } from '../../api'
import { useSave } from '../../api/save'
import { firstError } from '../../forms'
import { t } from '../../i18n'
import { StarInput } from '../../pictures/images'
import { Button, Field, FormError } from '../../ui'

/** Shown once a commission is finished. The review stays hidden until the artist approves it. */
export function ReviewForm({ code, name }: { code: string; name: string }) {
  const form = useForm({
    resolver: zodResolver(clientReviewSchema),
    defaultValues: { author: name, body: '', rating: 5 },
  })

  const send = useSave({ showsOwnError: true, save: (input: ClientReviewInput) => api.submitReview(code, input) })
  const [open, setOpen] = useState(false)

  if (send.isSuccess) {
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
    <form className="card pad stack" onSubmit={form.handleSubmit((values) => send.mutate(values))}>
      <div>
        <h3 style={{ fontSize: '1.1rem' }}>{t('track.review.formTitle')}</h3>
        <p className="muted small" style={{ marginTop: 2 }}>
          {t('track.review.formHint')}
        </p>
      </div>
      <Controller
        control={form.control}
        name="rating"
        render={({ field }) => <StarInput value={Number(field.value)} onChange={field.onChange} />}
      />
      <Field label={t('track.review.body')}>
        <textarea
          className="input"
          data-emotes
          {...form.register('body')}
          required
          minLength={5}
          maxLength={800}
          rows={3}
        />
      </Field>
      <Field label={t('track.review.name')}>
        <input className="input" {...form.register('author')} maxLength={60} required />
      </Field>
      <FormError message={firstError(form.formState.errors, send.error)} />
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <Button type="submit" loading={send.isPending}>
          {t('track.review.send')}
        </Button>
      </div>
    </form>
  )
}
