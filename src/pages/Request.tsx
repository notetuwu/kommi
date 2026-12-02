import { t } from '../i18n'
import { Send } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { api } from '../api'
import { Captcha } from '../captcha'
import { ImagePicker } from '../images'
import { addonAmount, addonLabel, money } from '../lib'
import { PublicShell, useSite } from '../site'
import { Button, Field, FormError } from '../ui'
import { AwaitingConfirm, Closed, Sent } from './request/Outcomes'

export default function Request() {
  const { site, reload } = useSite()
  const { settings, types, addons } = site
  const [params] = useSearchParams()
  const preselected = Number(params.get('type'))

  const [typeId, setTypeId] = useState<number | null>(types.some((t) => t.id === preselected && t.slotsLeft !== 0) ? preselected : null)
  /** How many of each extra are wanted, by its id. */
  const [picked, setPicked] = useState<Record<number, number>>({})
  const [accepted, setAccepted] = useState(false)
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
      const result = await api.submitRequest({ ...form, typeId, captcha, addons: JSON.stringify(picked), terms: accepted ? '1' : '' }, images)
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
  if (site.full) return <Closed full />

  // The same sum the server makes when the request arrives; this one is only for showing.
  const base = types.find((type) => type.id === typeId)?.price ?? null
  const extras = addons.reduce((sum, addon) => sum + addonAmount(addon, base ?? 0) * (picked[addon.id] ?? 0), 0)
  const estimate = base === null && extras === 0 ? null : (base ?? 0) + extras
  const pick = (id: number, qty: number) => setPicked((p) => ({ ...p, [id]: qty }))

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
                  <label key={type.id} className={`type-option ${type.slotsLeft === 0 ? 'full' : ''}`}>
                    <input type="radio" name="type" checked={typeId === type.id} onChange={() => setTypeId(type.id)} disabled={type.slotsLeft === 0} />
                    <strong>{type.name}</strong>
                    <span>{t('request.from', { price: money(type.price, settings.currency) })}</span>
                    {type.slotsLeft !== null && <span className="slots-note">{type.slotsLeft === 0 ? t('request.typeFull') : t('home.hero.slots', { count: type.slotsLeft })}</span>}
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

          {addons.length > 0 && (
            <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="small" style={{ fontWeight: 600, padding: 0 }}>
                {t('request.extras')}
              </legend>
              <p className="muted small" style={{ margin: '2px 0 8px' }}>
                {t('request.extrasHint')}
              </p>
              <div className="addon-list">
                {addons.map((addon) => (
                  <label key={addon.id} className="addon-option">
                    {addon.multiple ? (
                      <select className="input" value={picked[addon.id] ?? 0} onChange={(e) => pick(addon.id, Number(e.target.value))} aria-label={t('request.quantity', { name: addon.name })}>
                        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input type="checkbox" checked={!!picked[addon.id]} onChange={(e) => pick(addon.id, e.target.checked ? 1 : 0)} />
                    )}
                    <span className="grow">
                      <strong>{addon.name}</strong>
                      {addon.description && <span className="muted small"> · {addon.description}</span>}
                    </span>
                    <span className="tnum small">{addonLabel(addon, settings.currency)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {estimate !== null && (
            <div className="estimate">
              <span>
                <strong>{t('request.estimate')}</strong>
                <span className="muted small" style={{ display: 'block' }}>
                  {t('request.estimateHint')}
                </span>
              </span>
              <strong className="tnum">{t('request.from', { price: money(estimate, settings.currency) })}</strong>
            </div>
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

          {settings.terms.trim() && (
            <div className="terms-accept">
              <details>
                <summary>{t('request.termsShow')}</summary>
                <p className="prewrap muted small">{settings.terms}</p>
              </details>
              <label className="row" style={{ alignItems: 'flex-start' }}>
                <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} required />
                <span>{t('request.terms')}</span>
              </label>
            </div>
          )}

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
