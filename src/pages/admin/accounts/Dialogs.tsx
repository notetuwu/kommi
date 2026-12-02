import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { changePasswordSchema, newAccountSchema } from '../../../../shared/schemas/account'
import type { Account } from '../../../../shared/types'
import { api } from '../../../api'
import { useSave } from '../../../api/save'
import { firstError } from '../../../forms'
import { Button, Field, FormError, Modal } from '../../../ui'

const passwordForm = changePasswordSchema.extend({ repeat: z.string() }).refine((form) => form.next === form.repeat, {
  message: 'The two new passwords do not match.',
  path: ['repeat'],
})

export function AddAccount({
  onClose,
  onAdded,
}: {
  onClose: () => void
  onAdded: (accounts: Account[], username: string, token: string) => void
}) {
  const form = useForm({ resolver: zodResolver(newAccountSchema), defaultValues: { username: '' } })
  const add = useSave({
    showsOwnError: true,
    save: api.addAccount,
    onSaved: (result, username) => onAdded(result.accounts, username, result.inviteToken),
  })

  return (
    <Modal title="Add an account" onClose={onClose}>
      <form className="stack" onSubmit={form.handleSubmit(({ username }) => add.mutate(username))}>
        <p className="muted small">
          Pick a username for them. You then get a one-time link they use to choose their own password.
        </p>
        <Field label="Username">
          <input
            className="input"
            {...form.register('username')}
            maxLength={30}
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
            required
            placeholder="e.g. alex"
          />
        </Field>
        <FormError message={firstError(form.formState.errors, add.error)} />
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={add.isPending}>
            Create and get link
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export function ChangePassword({ onClose, onChanged }: { onClose: () => void; onChanged: () => void }) {
  const form = useForm({ resolver: zodResolver(passwordForm), defaultValues: { current: '', next: '', repeat: '' } })
  const change = useSave({
    showsOwnError: true,
    save: api.changePassword,
    onSaved: () => {
      onChanged()
      onClose()
    },
  })

  return (
    <Modal title="Change your password" onClose={onClose}>
      <form className="stack" onSubmit={form.handleSubmit(({ current, next }) => change.mutate({ current, next }))}>
        <Field label="Current password">
          <input
            className="input"
            type="password"
            {...form.register('current')}
            autoComplete="current-password"
            autoFocus
            required
          />
        </Field>
        <Field label="New password" hint="At least 12 characters. Other devices will be logged out.">
          <input
            className="input"
            type="password"
            {...form.register('next')}
            autoComplete="new-password"
            minLength={12}
            required
          />
        </Field>
        <Field label="Type the new one again">
          <input className="input" type="password" {...form.register('repeat')} autoComplete="new-password" required />
        </Field>
        <FormError message={firstError(form.formState.errors, change.error)} />
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={change.isPending}>
            Change password
          </Button>
        </div>
      </form>
    </Modal>
  )
}
