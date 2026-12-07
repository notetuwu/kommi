import { zodResolver } from '@hookform/resolvers/zod'
import { Send } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useSearchParams } from 'react-router'
import { questionsFor } from '../../shared/types'
import { api } from '../api'
import { useSave } from '../api/save'
import { firstError } from '../forms'
import { t } from '../i18n'
import { ImagePicker } from '../pictures/images'
import { Captcha } from '../services/captcha'
import { PublicShell, useSite } from '../site'
import { Button, Checkbox, Field, FormError } from '../ui'
import { Choices } from './request/Choices'
import { ContactFields } from './request/Contact'
import { AwaitingConfirm, Closed, Sent } from './request/Outcomes'
import { Questions } from './request/Questions'
import { schema } from './request/schema'
import { TurnNotice } from './request/TurnNotice'
import { useHeldTurn } from './request/turn'

/** The request form, once it is known whether a slot is held for this visitor. */
export default function Request() {
  const turn = useHeldTurn()
  return turn.loading ? null : <RequestForm turn={turn} />
}

function RequestForm({ turn }: { turn: ReturnType<typeof useHeldTurn> }) {
  const { site, reload } = useSite()
  const { settings, types } = site
  const [params] = useSearchParams()
  const preselected = types.find(
    (type) => type.id === Number(params.get('type')) && (type.slotsLeft !== 0 || type.id === turn.held),
  )

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      contact: '',
      title: '',
      description: '',
      refs: '',
      address: '',
      website: '',
      typeId: preselected ? String(preselected.id) : '',
      picked: {},
      accepted: false,
    },
  })

  const [images, setImages] = useState<File[]>([])
  /** Answers to the artist's own questions, by question id. */
  const [answers, setAnswers] = useState<Record<string, string>>({})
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
    send.mutate({
      ...fields,
      addons: JSON.stringify(picked),
      answers: JSON.stringify(answers),
      terms: accepted ? '1' : '',
      captcha,
      images,
      turn: turn.token,
    }),
  )

  if (send.data) {
    const { name = '', contact = '' } = form.getValues()
    const sender = { name: name.trim(), contact: contact.trim() }

    return 'code' in send.data ? <Sent code={send.data.code} form={sender} /> : <AwaitingConfirm form={sender} />
  }

  if (!site.taking) return <Closed />
  // A slot held for this visitor is theirs, even while everything else is taken.
  if (site.full && turn.held === undefined) return <Closed full />

  return (
    <PublicShell>
      <div className="page container narrow">
        <h1 className="page-title">{t('request.title')}</h1>
        <p className="muted" style={{ marginBottom: 28 }}>
          {t('request.intro')}
        </p>
        <TurnNotice until={turn.until} gone={turn.gone} />

        <form className="card pad stack" onSubmit={submit} style={{ gap: 22 }}>
          <Choices
            typeId={form.watch('typeId')}
            onType={(id) => form.setValue('typeId', id)}
            picked={form.watch('picked')}
            onPick={(id, qty) => form.setValue('picked', { ...form.getValues('picked'), [id]: qty })}
            held={turn.held}
          />

          <div className="form-grid">
            <ContactFields register={form.register} confirmEmail={site.confirmEmail} />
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
            {types.find((type) => String(type.id) === form.watch('typeId'))?.shipping != null && (
              <Field label={t('request.address')} hint={t('request.addressHint')} className="full">
                <textarea className="input" {...form.register('address')} required maxLength={500} rows={3} />
              </Field>
            )}
            <Questions
              questions={questionsFor(settings.questions, form.watch('typeId') ? Number(form.watch('typeId')) : null)}
              answers={answers}
              onAnswer={(id, answer) => setAnswers((all) => ({ ...all, [id]: answer }))}
            />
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
                <Checkbox {...form.register('accepted')} required />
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
