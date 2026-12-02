import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { type UseFormRegisterReturn, useForm } from 'react-hook-form'
import { codeSchema } from '../../../../shared/schemas/account'
import { api } from '../../../api'
import { queries } from '../../../api/queries'
import { useSave } from '../../../api/save'
import { firstError } from '../../../forms'
import { Button, CopyButton, Field, FormError, Modal } from '../../../ui'

function CodeInput(field: UseFormRegisterReturn) {
  return (
    <input
      className="input"
      {...field}
      inputMode="numeric"
      autoComplete="one-time-code"
      placeholder="123456"
      maxLength={12}
      autoFocus
      required
      style={{ fontSize: '1.2rem', letterSpacing: '0.2em', textAlign: 'center' }}
    />
  )
}

export function Setup({ onClose, onEnabled }: { onClose: () => void; onEnabled: () => void }) {
  const form = useForm({ resolver: zodResolver(codeSchema), defaultValues: { code: '' } })
  const start = useQuery(queries.twoFactorSetup())
  const { secret, qr } = start.data ?? { secret: '', qr: '' }
  const enable = useSave({ showsOwnError: true, save: api.twoFactorEnable, onSaved: onEnabled })
  const recoveryCodes = enable.data?.recoveryCodes

  if (recoveryCodes) {
    return (
      <Modal title="Save your recovery codes" onClose={onClose}>
        <div className="stack">
          <p className="muted small">
            If you ever lose your phone, each of these codes lets you log in once instead of the app code. They are
            shown only now - keep them somewhere safe, like a password manager or a printed note.
          </p>
          <div className="recovery-codes">
            {recoveryCodes.map((item) => (
              <code key={item}>{item}</code>
            ))}
          </div>
          <div className="modal-actions" style={{ marginTop: 4 }}>
            <CopyButton text={recoveryCodes.join('\n')} label="Copy codes" />
            <Button onClick={onClose}>I have saved them</Button>
          </div>
        </div>
      </Modal>
    )
  }

  return (
    <Modal title="Turn on two-step login" onClose={onClose}>
      <form className="stack" onSubmit={form.handleSubmit(({ code }) => enable.mutate(code))}>
        <p className="muted small">
          1. Open an authenticator app (Google Authenticator, Authy, 1Password, Microsoft Authenticator...) and scan
          this code.
        </p>
        <div style={{ display: 'grid', placeItems: 'center', gap: 10 }}>
          {qr ? (
            <img
              src={qr}
              alt="QR code for the authenticator app"
              width={220}
              height={220}
              style={{ borderRadius: 10 }}
            />
          ) : (
            <div style={{ width: 220, height: 220 }} />
          )}
          {secret && (
            <span className="muted small" style={{ textAlign: 'center' }}>
              Can't scan? Type this key into the app:
              <code
                style={{
                  display: 'block',
                  marginTop: 4,
                  color: 'var(--ink)',
                  letterSpacing: '0.08em',
                  overflowWrap: 'anywhere',
                }}
              >
                {secret.match(/.{1,4}/g)?.join(' ')}
              </code>
            </span>
          )}
        </div>
        <Field label="2. Enter the 6-digit code the app shows">
          <CodeInput {...form.register('code')} />
        </Field>
        <FormError message={firstError(form.formState.errors, enable.error ?? start.error)} />
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={enable.isPending} disabled={!secret}>
            Turn on
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export function Disable({ onClose, onDisabled }: { onClose: () => void; onDisabled: () => void }) {
  const form = useForm({ resolver: zodResolver(codeSchema), defaultValues: { code: '' } })
  const disable = useSave({ showsOwnError: true, save: api.twoFactorDisable, onSaved: onDisabled })

  return (
    <Modal title="Turn off two-step login" onClose={onClose}>
      <form className="stack" onSubmit={form.handleSubmit(({ code }) => disable.mutate(code))}>
        <Field label="Enter a code from your app (or a recovery code) to confirm">
          <CodeInput {...form.register('code')} />
        </Field>
        <FormError message={firstError(form.formState.errors, disable.error)} />
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={disable.isPending}>
            Turn off
          </Button>
        </div>
      </form>
    </Modal>
  )
}
