import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useSearchParams } from 'react-router'
import { answerExtras, questionsFor } from '../../shared/types'
import { api } from '../api'
import { useSave } from '../api/save'
import { firstError } from '../forms'
import { t } from '../i18n'
import { ImagePicker } from '../pictures/images'
import { Captcha } from '../services/captcha'
import { PublicShell, useSite } from '../site'
import { Field } from '../ui'
import { Choices } from './request/Choices'
import { Chosen, SpamTrap } from './request/Chosen'
import { ContactFields } from './request/Contact'
import { AwaitingConfirm, Closed, Sent } from './request/Outcomes'
import { Questions } from './request/Questions'
import { missingPart, SendBlock } from './request/SendBlock'
import { Start } from './request/Start'
import { emptyForm, schema } from './request/schema'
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
    defaultValues: emptyForm(preselected ? String(preselected.id) : ''),
  })

  /** The first step, where the type is picked and the terms are accepted, comes before the form. */
  const hasStart = types.length > 0 || !!settings.terms.trim() || !!settings.confirmations.trim()
  const [started, setStarted] = useState(!hasStart)
  const chosen = types.find((type) => String(type.id) === form.watch('typeId'))
  const asked = questionsFor(settings.questions, chosen?.id ?? null)

  const [images, setImages] = useState<File[]>([])
  /** Answers to the artist's own questions, by question id. */
  const [answers, setAnswers] = useState<Record<string, string>>({})
  /** When the form was opened, as the server stamped it: tells it how long someone took to fill it in. */
  const [stamp] = useState(site.formStamp)
  const [captcha, setCaptcha] = useState('')
  /** Bumped after a failed attempt, to get a fresh spam-check token: each one works once. */
  const [captchaRound, setCaptchaRound] = useState(0)
  const [rights, unchecked] = [site.licences.length > 0, !!site.turnstileSiteKey && !captcha]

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

  const submit = form.handleSubmit(({ picked, notes, accepted, ...fields }) =>
    send.mutate({
      ...fields,
      addons: JSON.stringify(picked),
      addonNotes: JSON.stringify(notes),
      answers: JSON.stringify(answers),
      terms: accepted ? '1' : '',
      captcha,
      images,
      turn: turn.token,
      stamp,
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
      <div className="page container">
        <h1 className="page-title">{t('request.title')}</h1>
        <p className="muted" style={{ marginBottom: 28 }}>
          {t('request.intro')}
        </p>
        <TurnNotice until={turn.until} gone={turn.gone} />

        {!started && (
          <Start
            typeId={form.watch('typeId')}
            onType={(id) => form.setValue('typeId', id)}
            held={turn.held}
            accepted={form.watch('accepted')}
            onStart={() => {
              form.setValue('accepted', true)
              setStarted(true)
              window.scrollTo({ top: 0 })
            }}
          />
        )}

        <form className="request-layout" onSubmit={submit} hidden={!started}>
          <div className="request-side">
            <Choices
              form={form}
              typeId={form.watch('typeId')}
              more={answerExtras(asked, answers).reduce((sum, extra) => sum + extra.amount, 0)}
              header={
                hasStart && <Chosen type={chosen} currency={settings.currency} onChange={() => setStarted(false)} />
              }
              footer={
                <SendBlock
                  missing={missingPart({ values: form.watch(), asked, answers, type: chosen, rights, unchecked })}
                  sending={send.isPending}
                  uploading={images.length > 0}
                  error={firstError(form.formState.errors, send.error)}
                />
              }
            />
          </div>

          <div className="sheet stack">
            <div className="form-grid">
              <ContactFields form={form} confirmEmail={site.confirmEmail} />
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
                questions={asked}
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

            <SpamTrap register={form.register} />
            {site.turnstileSiteKey && (
              <Captcha siteKey={site.turnstileSiteKey} round={captchaRound} onToken={setCaptcha} />
            )}
          </div>
        </form>
      </div>
    </PublicShell>
  )
}
