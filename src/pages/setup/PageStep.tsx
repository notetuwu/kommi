import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import type { z } from 'zod'
import { setupSchema } from '../../../shared/schemas/account'
import { firstError } from '../../forms'
import { ACCENTS, CURRENCIES } from '../../options'
import { ColourPicker, Dropdown, Field } from '../../ui'
import { StepCard } from './StepCard'

const schema = setupSchema.pick({ artistName: true, tagline: true, currency: true, accent: true })
export type PageValues = z.output<typeof schema>

interface Props {
  values: PageValues
  saving: boolean
  error: Error | null
  onBack: (values: PageValues) => void
  onDone: (values: PageValues) => void
}

/** The basics visitors see. Everything here can be changed later in Settings. */
export function PageStep({ values, saving, error, onBack, onDone }: Props) {
  const form = useForm({ resolver: zodResolver(schema), defaultValues: values })
  const accent = form.watch('accent') ?? values.accent
  return (
    <StepCard
      number={3}
      title="Your page"
      intro="The basics your visitors see. You can change all of this later in Settings."
      onSubmit={form.handleSubmit(onDone)}
      error={firstError(form.formState.errors, error)}
      busy={saving}
      onBack={() => onBack({ ...values, ...form.getValues() } as PageValues)}
      submitLabel="Finish and open my dashboard"
    >
      <Field label="Your artist name">
        <input className="input" {...form.register('artistName')} maxLength={60} autoFocus required />
      </Field>
      <Field label="One line about what you do" optional>
        <input
          className="input"
          {...form.register('tagline')}
          maxLength={160}
          placeholder="Custom illustrations, drawn with care."
        />
      </Field>
      <Field label="Currency for your prices">
        <Controller
          control={form.control}
          name="currency"
          render={({ field }) => (
            <Dropdown
              variant="field"
              label="Currency for your prices"
              value={field.value ?? ''}
              options={CURRENCIES.map((c) => ({ value: c, name: c }))}
              onPick={field.onChange}
            />
          )}
        />
      </Field>
      <div className="field">
        <span className="label">Accent colour</span>
        <div className="color-field">
          <ColourPicker label="Accent colour" value={accent} onChange={(colour) => form.setValue('accent', colour)} />
          <div className="swatches">
            {ACCENTS.map((color) => (
              <button
                key={color}
                type="button"
                className="swatch"
                style={{ background: color }}
                aria-label={`Use ${color}`}
                aria-pressed={accent.toLowerCase() === color}
                onClick={() => form.setValue('accent', color)}
              />
            ))}
          </div>
        </div>
      </div>
    </StepCard>
  )
}
