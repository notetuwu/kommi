import { zodResolver } from '@hookform/resolvers/zod'
import { Send } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useSearchParams } from 'react-router'
import { z } from 'zod'
import { requestSchema } from '../../shared/schemas/request'
import { api } from '../api'
import { useSave } from '../api/save'
import { Captcha } from '../captcha'
import { firstError } from '../forms'
import { t } from '../i18n'
import { ImagePicker } from '../images'
import { PublicShell, useSite } from '../site'
import { Button, Field, FormError } from '../ui'
import { Choices } from './request/Choices'
import { AwaitingConfirm, Closed, Sent } from './request/Outcomes'

const schema = requestSchema.omit({ addons: true, terms: true, captcha: true }).extend({
  typeId: z.string(),
  /** How many of each extra are wanted, by its id. */
  picked: z.record(z.string(), z.number()),
  accepted: z.boolean(),
})

export default function Request() {
  const { site, reload } = useSite()
  const { settings, types } = site
  const [params] = useSearchParams()
  const preselected = types.find((type) => type.id === Number(params.get('type')) && type.slotsLeft !== 0)

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      contact: '',
      title: '',
      description: '',
      refs: '',
      website: '',
      typeId: preselected ? String(preselected.id) : '',
      picked: {},
      accepted: false,
    },
  })
  const [images, setImages] = useState<File[]>([])
  const [captcha, setCaptcha] = useState('')
  /** Bumped after a failed attempt, to get a fresh spam-check token: each one works once. */
  const [captchaRound, setCaptchaRound] = useState(0)

  const send = useSave({
    showsOwnError: true,
    save: api.submitRequest,
    onSaved: () => {
      window.scrollTo({ top: 0 })
      void reload()
    },
    onFailed: () => {
      setCaptcha('')
      setCaptchaRound((round) => round + 1)
    },
  })
  const submit = form.handleSubmit(({ picked, accepted, ...fields }) =>
    send.mutate({ ...fields, addons: JSON.stringify(picked), terms: accepted ? '1' : '', captcha, images }),
  )

  if (send.data) {
    const { name = '', contact = '' } = form.getValues()
    const sender = { name: name.trim(), contact: contact.trim() }
    return 'code' in send.data ? <Sent code={send.data.code} form={sender} /> : <AwaitingConfirm form={sender} />
  }
  if (!settings.open) return <Closed />
  if (site.full) return <Closed full />

  return (
    <PublicShell>
      <div className="page container narrow">
        <h1 className="page-title">{t('request.title')}</h1>
        <p className="muted" style={{ marginBottom: 28 }}>
          {t('request.intro')}
        </p>

        <form className="card pad stack" onSubmit={submit} style={{ gap: 22 }}>
          <Choices
            typeId={form.watch('typeId')}
            onType={(id) => form.setValue('typeId', id)}
            picked={form.watch('picked')}
            onPick={(id, qty) => form.setValue('picked', { ...form.getValues('picked'), [id]: qty })}
          />

          <div className="form-grid">
            <Field label={t('request.name')}>
              <input className="input" {...form.register('name')} required maxLength={80} autoComplete="name" />
            </Field>
            {site.confirmEmail ? (
              <Field label={t('request.email')} hint={t('request.emailHint')}>
                <input
                  className="input"
                  type="email"
                  {...form.register('contact')}
                  required
                  maxLength={160}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </Field>
            ) : (
              <Field label={t('request.contact')} hint={t('request.contactHint')}>
                <input
                  className="input"
                  {...form.register('contact')}
                  required
                  maxLength={160}
                  placeholder="you@example.com"
                />
              </Field>
            )}
            <Field label={t('request.titleLabel')} optional className="full">
              <input
                className="input"
                {...form.register('title')}
                maxLength={120}
                placeholder={t('request.titlePlaceholder')}
              />
            </Field>
            <Field label={t('request.idea')} className="full" hint={t('request.ideaHint')}>
              <textarea
                className="input"
                {...form.register('description')}
                required
                minLength={10}
                maxLength={4000}
                rows={6}
              />
            </Field>
            <div className="field full">
              <span className="label">
                {t('request.images')}
                <span className="optional">{t('common.optional')}</span>
              </span>
              <ImagePicker files={images} onChange={setImages} />
              <span className="hint">{t('request.imagesHint')}</span>
            </div>
            <Field label={t('request.links')} optional className="full" hint={t('request.linksHint')}>
              <textarea
                className="input"
                {...form.register('refs')}
                maxLength={2000}
                rows={2}
                style={{ minHeight: 64 }}
              />
            </Field>
          </div>

          {/* Spam trap: hidden from people, tempting for bots. */}
          <div className="hp" aria-hidden="true">
            <label>
              Website
              <input tabIndex={-1} autoComplete="off" {...form.register('website')} />
            </label>
          </div>

          {settings.terms.trim() && (
            <div className="terms-accept">
              <details>
                <summary>{t('request.termsShow')}</summary>
                <p className="prewrap muted small">{settings.terms}</p>
              </details>
              <label className="row" style={{ alignItems: 'flex-start' }}>
                <input type="checkbox" {...form.register('accepted')} required />
                <span>{t('request.terms')}</span>
              </label>
            </div>
          )}

          {site.turnstileSiteKey && (
            <Captcha siteKey={site.turnstileSiteKey} round={captchaRound} onToken={setCaptcha} />
          )}

          <FormError message={firstError(form.formState.errors, send.error)} />
          <div className="row between wrap">
            <span className="muted small">{t('request.note')}</span>
            <Button type="submit" size="lg" loading={send.isPending} disabled={!!site.turnstileSiteKey && !captcha}>
              {!send.isPending && <Send />}
              {send.isPending && images.length ? t('request.uploading') : t('request.send')}
            </Button>
          </div>
        </form>
      </div>
    </PublicShell>
  )
}
