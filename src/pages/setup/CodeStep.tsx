import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useParams } from 'react-router'
import { setupCodeSchema } from '../../../shared/schemas/account'
import { api } from '../../api'
import { useSave } from '../../api/save'
import { firstError } from '../../forms'
import { Field } from '../../ui'
import { StepCard } from './StepCard'

/** Proves the site belongs to whoever is setting it up. */
export function CodeStep({ onDone }: { onDone: (code: string) => void }) {
  const linkCode = useParams().code ?? ''
  const form = useForm({ resolver: zodResolver(setupCodeSchema), defaultValues: { code: linkCode } })
  const check = useSave({ showsOwnError: true, save: api.setupCheck, onSaved: (_answer, code) => onDone(code) })

  // Arriving through the link from the installer: the code is already there.
  const { mutate } = check

  useEffect(() => {
    if (linkCode) mutate(linkCode)
  }, [linkCode, mutate])

  return (
    <StepCard
      number={1}
      title="Welcome! Let's set up your site"
      intro={
        'To prove this site is yours, enter the setup code. The installer showed it at the end, as part of a link. On a hosting service, it is in the app\'s log, in a line starting with "[setup]".'
      }
      onSubmit={form.handleSubmit(({ code }) => check.mutate(code))}
      error={firstError(form.formState.errors, check.error)}
      busy={check.isPending}
    >
      <Field label="Setup code">
        <input
          className="input"
          {...form.register('code')}
          autoCapitalize="none"
          spellCheck={false}
          autoFocus
          required
        />
      </Field>
    </StepCard>
  )
}
