import { useQuery } from '@tanstack/react-query'
import { Save, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import type { SiteSettings } from '../../../../../shared/types'
import { queries } from '../../../../api/queries'
import { Emotes } from '../../../../chat/emotes'
import { CURRENCIES } from '../../../../look/options'
import { useSite } from '../../../../site'
import { Button, Dropdown, Field, Switch } from '../../../../ui'
import { Confirmations } from './Confirmations'

interface Props {
  form: UseFormReturn<SiteSettings>
  saving: boolean
  dirty: boolean
  onSave: () => void
}

/** A text as visitors will see it, with the emotes in it drawn. */
const EmotePreview = ({ text }: { text: string }) =>
  text ? (
    <div className="emote-preview prewrap">
      <Emotes>{text}</Emotes>
    </div>
  ) : null

/** What visitors see: name, texts, currency and colour. */
export function PageForm({ form, saving, dirty, onSave }: Props) {
  const { site } = useSite()
  const hasEmotes = Object.keys(useQuery(queries.emotes()).data ?? {}).length > 0
  const [showEmotes, setShowEmotes] = useState(false)

  return (
    <form className="card pad" onSubmit={form.handleSubmit(onSave)}>
      <div className="card-head">
        <h3>
          <UserRound /> Your page
        </h3>
        <Button type="submit" size="sm" loading={saving} disabled={!dirty}>
          {!saving && <Save />}
          {dirty ? 'Save changes' : 'Saved'}
        </Button>
      </div>
      <div className="form-grid">
        <Field label="Artist name">
          <input className="input" {...form.register('artistName')} required maxLength={60} />
        </Field>
        <Field label="Contact" hint="Shown in the footer and on tracking pages.">
          <input className="input" {...form.register('contact')} maxLength={200} placeholder="@handle or email" />
        </Field>
        {hasEmotes && (
          <div className="full">
            <Switch
              checked={showEmotes}
              onChange={setShowEmotes}
              title="Show my emotes"
              description="Shows your tagline and your about text below their boxes with the emotes drawn in, before you save."
            />
          </div>
        )}
        <Field
          label="Main heading"
          optional
          className="full"
          hint={`The big line at the top of your home page. Empty shows "Art commissions by ${form.watch('artistName')}", in each visitor's language; {name} puts in your name.`}
        >
          <input
            className="input"
            {...form.register('heroTitle')}
            maxLength={80}
            placeholder={`Art commissions by ${form.watch('artistName')}`}
          />
        </Field>
        <Field label="Tagline" className="full">
          <input className="input" data-emotes {...form.register('tagline')} maxLength={160} />
          {showEmotes && <EmotePreview text={form.watch('tagline')} />}
        </Field>
        <Field label="About you" optional className="full">
          <textarea className="input" data-emotes {...form.register('bio')} maxLength={2000} rows={3} />
          {showEmotes && <EmotePreview text={form.watch('bio')} />}
        </Field>
        <Field
          label="Terms"
          optional
          className="full"
          hint="Payment rules, what you will and won't draw, usage rights, turnaround..."
        >
          <textarea className="input" {...form.register('terms')} maxLength={6000} rows={5} />
        </Field>
        <Confirmations
          value={form.watch('confirmations')}
          onChange={(value) => form.setValue('confirmations', value, { shouldDirty: true })}
        />
        <Field
          label="Watermark text"
          optional
          className="full"
          hint="Stamped across preview images you attach to updates, when you leave the watermark switch on. Empty uses your artist name."
        >
          <input
            className="input"
            {...form.register('watermarkText')}
            maxLength={40}
            placeholder={form.watch('artistName')}
          />
        </Field>
        <Field
          label="PayPal.me username"
          optional
          className="full"
          hint={
            site.paypalClientId
              ? 'Not needed right now: PayPal payments are connected (below), so clients pay on their tracking page and payments record themselves.'
              : "Adds a pay button to each client's tracking page, with the amount they still owe filled in. You still record the payment here once it arrives."
          }
        >
          <input
            className="input"
            {...form.register('paypalMe')}
            maxLength={80}
            placeholder="e.g. yourname (from paypal.me/yourname)"
          />
        </Field>
        <Field label="Currency">
          <Controller
            control={form.control}
            name="currency"
            render={({ field }) => (
              <Dropdown
                variant="field"
                label="Currency"
                value={field.value ?? ''}
                options={CURRENCIES.map((c) => ({ value: c, name: c }))}
                onPick={field.onChange}
              />
            )}
          />
        </Field>
      </div>
    </form>
  )
}
