import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { setupSchema } from '../../../shared/schemas/account'
import { firstError } from '../../forms'
import { Field } from '../../ui'
import { StepCard } from './StepCard'

const schema = z
  .object({ username: setupSchema.shape.username, password: setupSchema.shape.password, repeat: z.string() })
  .refine((form) => form.password === form.repeat, { message: 'The two passwords do not match.', path: ['repeat'] })

export type AccountValues = z.output<typeof schema>

/** The login the artist will use for the dashboard. */
export function AccountStep({ values, onDone }: { values: AccountValues; onDone: (values: AccountValues) => void }) {
  const form = useForm({ resolver: zodResolver(schema), defaultValues: values })
  return (
    <StepCard
      number={2}
      title="Create your login"
      intro="You will use this to open your dashboard. Save it in a password manager, or write it down somewhere safe."
      onSubmit={form.handleSubmit(onDone)}
      error={firstError(form.formState.errors)}
    >
      <Field label="Username" hint="Letters and numbers, no spaces.">
        <input
          className="input"
          {...form.register('username')}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={30}
          autoFocus
          required
        />
      </Field>
      <Field label="Password" hint="At least 12 characters. A few random words work well.">
        <input className="input" type="password" {...form.register('password')} autoComplete="new-password" required />
      </Field>
      <Field label="Type the password again">
        <input className="input" type="password" {...form.register('repeat')} autoComplete="new-password" required />
      </Field>
    </StepCard>
  )
}
