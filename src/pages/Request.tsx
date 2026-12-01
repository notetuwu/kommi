import { t } from '../i18n'
import { Send } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { api } from '../api'
import { Captcha } from '../captcha'
import { ImagePicker } from '../images'
import { money } from '../lib'
import { PublicShell, useSite } from '../site'
import { Button, Field, FormError } from '../ui'
import { AwaitingConfirm, Closed, Sent } from './request/Outcomes'

export default function Request() {
  const { site, reload } = useSite()
  const { settings, types } = site
  const [params] = useSearchParams()
  const preselected = Number(params.get('type'))

  const [typeId, setTypeId] = useState<number | null>(types.some((t) => t.id === preselected) ? preselected : null)
  const [form, setForm] = useState({ name: '', contact: '', title: '', description: '', refs: '', website: '' })
  const [images, setImages] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [code, setCode] = useState<string | null>(null)
  /** The request is waiting for the client to confirm it from their inbox. */
  const [awaitingConfirm, setAwaitingConfirm] = useState(false)
  const [captcha, setCaptcha] = useState('')
  /** Bumped after a failed attempt, to get a fresh spam-check token: each one works once. */
  const [captchaRound, setCaptchaRound] = useState(0)

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const result = await api.submitRequest({ ...form, typeId, captcha }, images)
      if (result.code) setCode(result.code)
      else setAwaitingConfirm(true)
      window.scrollTo({ top: 0 })
      void reload()
    } catch (err) {
      setError((err as Error).message)
      setCaptcha('')
      setCaptchaRound((round) => round + 1)
    } finally {
      setBusy(false)
    }
  }

  if (awaitingConfirm) return <AwaitingConfirm form={form} />
  if (code) return <Sent code={code} form={form} />
  if (!settings.open) return <Closed />

  return (
    <PublicShell>
      <div className="page container narrow">
        <h1 className="page-title">{t('request.title')}</h1>
        <p className="muted" style={{ marginBottom: 28 }}>
          {t('request.intro')}
        </p>

        <form className="card pad stack" onSubmit={submit} style={{ gap: 22 }}>
          {types.length > 0 && (
            <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="small" style={{ fontWeight: 600, marginBottom: 8, padding: 0 }}>
                {t('request.what')}
              </legend>
              <div className="type-picker">
                {types.map((type) => (
                  <label key={type.id} className="type-option">
                    <input type="radio" name="type" checked={typeId === type.id} onChange={() => setTypeId(type.id)} />
                    <strong>{type.name}</strong>
                    <span>{t('request.from', { price: money(type.price, settings.currency) })}</span>
                  </label>
                ))}
                <label className="type-option">
                  <input type="radio" name="type" checked={typeId === null} onChange={() => setTypeId(null)} />
                  <strong>{t('request.other')}</strong>
                  <span>{t('request.otherHint')}</span>
                </label>
              </div>
            </fieldset>
          )}

          <div className="form-grid">
            <Field label={t('request.name')}>
              <input className="input" value={form.name} onChange={set('name')} required maxLength={80} autoComplete="name" />
            </Field>
            {site.confirmEmail ? (
              <Field label={t('request.email')} hint={t('request.emailHint')}>
                <input className="input" type="email" value={form.contact} onChange={set('contact')} required maxLength={160} placeholder="you@example.com" autoComplete="email" />
              </Field>
            ) : (
              <Field label={t('request.contact')} hint={t('request.contactHint')}>
                <input className="input" value={form.contact} onChange={set('contact')} required maxLength={160} placeholder="you@example.com" />
              </Field>
            )}
            <Field label={t('request.titleLabel')} optional className="full">
              <input className="input" value={form.title} onChange={set('title')} maxLength={120} placeholder={t('request.titlePlaceholder')} />
            </Field>
            <Field label={t('request.idea')} className="full" hint={t('request.ideaHint')}>
              <textarea className="input" value={form.description} onChange={set('description')} required minLength={10} maxLength={4000} rows={6} />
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
              <textarea className="input" value={form.refs} onChange={set('refs')} maxLength={2000} rows={2} style={{ minHeight: 64 }} />
            </Field>
          </div>

          {/* Spam trap: hidden from people, tempting for bots. */}
          <div className="hp" aria-hidden="true">
            <label>
              Website
              <input tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
            </label>
          </div>

          {site.turnstileSiteKey && <Captcha siteKey={site.turnstileSiteKey} round={captchaRound} onToken={setCaptcha} />}

          <FormError message={error} />
          <div className="row between wrap">
            <span className="muted small">{t('request.note')}</span>
            <Button type="submit" size="lg" loading={busy} disabled={!!site.turnstileSiteKey && !captcha}>
              {!busy && <Send />}
              {busy && images.length ? t('request.uploading') : t('request.send')}
            </Button>
          </div>
        </form>
      </div>
    </PublicShell>
  )
}
