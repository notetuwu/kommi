import { type SetStateAction, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import type { SiteSettings } from '../../../../shared/types'

/**
 * The settings being edited. They are one form, shared by the cards of several tabs and shown live
 * in the preview: boxes register with `form`, and cards with pickers and switches use `values` and `change`.
 */
export function useSettingsForm(saved: SiteSettings) {
  const form = useForm<SiteSettings>({ defaultValues: saved })
  const { reset, getValues } = form
  const change = useCallback(
    (next: SetStateAction<SiteSettings>) => reset(typeof next === 'function' ? next(getValues()) : next),
    [reset, getValues],
  )

  const values = form.watch()

  return { form, values, change, dirty: JSON.stringify(values) !== JSON.stringify(saved) }
}
