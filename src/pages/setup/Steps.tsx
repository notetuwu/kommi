import type { Dispatch, SetStateAction } from 'react'
import { ACCENTS, CURRENCIES } from '../../options'
import { Field } from '../../ui'

export interface SetupForm {
  username: string
  password: string
  repeat: string
  artistName: string
  tagline: string
  currency: string
  accent: string
}

interface Props {
  form: SetupForm
  setForm: Dispatch<SetStateAction<SetupForm>>
}

const setter = (setForm: Props['setForm'], key: keyof SetupForm) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))

/** The login the artist will use for the dashboard. */
export function AccountStep({ form, setForm }: Props) {
  return (
    <>
      <div>
        <h1 style={{ fontSize: '1.7rem' }}>Create your login</h1>
        <p className="muted small" style={{ marginTop: 4 }}>
          You will use this to open your dashboard. Save it in a password manager, or write it down somewhere safe.
        </p>
      </div>
      <Field label="Username" hint="Letters and numbers, no spaces.">
        <input className="input" value={form.username} onChange={setter(setForm, 'username')} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={30} autoFocus required />
      </Field>
      <Field label="Password" hint="At least 12 characters.">
        <input className="input" type="password" value={form.password} onChange={setter(setForm, 'password')} autoComplete="new-password" required />
      </Field>
      <Field label="Type the password again">
        <input className="input" type="password" value={form.repeat} onChange={setter(setForm, 'repeat')} autoComplete="new-password" required />
      </Field>
    </>
  )
}

/** The basics visitors see. Everything here can be changed later in Settings. */
export function PageStep({ form, setForm }: Props) {
  return (
    <>
      <div>
        <h1 style={{ fontSize: '1.7rem' }}>Your page</h1>
        <p className="muted small" style={{ marginTop: 4 }}>
          The basics your visitors see. You can change all of this later in Settings.
        </p>
      </div>
      <Field label="Your artist name">
        <input className="input" value={form.artistName} onChange={setter(setForm, 'artistName')} maxLength={60} autoFocus required />
      </Field>
      <Field label="One line about what you do" optional>
        <input className="input" value={form.tagline} onChange={setter(setForm, 'tagline')} maxLength={160} placeholder="Custom illustrations, drawn with care." />
      </Field>
      <Field label="Currency for your prices">
        <select className="input" value={form.currency} onChange={setter(setForm, 'currency')}>
          {CURRENCIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </Field>
      <div className="field">
        <span className="label">Accent colour</span>
        <div className="color-field">
          <input type="color" value={form.accent} onChange={setter(setForm, 'accent')} aria-label="Custom accent colour" />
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
    </>
  )
}
