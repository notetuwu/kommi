import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import type { SiteSettings } from '../../../../../shared/types'
import { queries } from '../../../../api/queries'
import type { Toggle } from '../Cards'
import type { LookProps } from '../LookParts'
import { StagesCard } from '../stages/StagesCard'
import { AddonsCard } from './Addons'
import { Offering } from './Offering'
import { QuestionsCard } from './Questions'
import { TypesCard } from './Types'
import { WorkKindCard } from './WorkKind'

interface Props extends LookProps {
  toggle: Toggle
  /** A kind of work was filled in: the settings as they are now. */
  onApplied: (settings: SiteSettings) => void
}

/**
 * Settings -> What you offer. Either the list of commission types with everything they share, or the page
 * of one type, which shows all that belongs to it in one place.
 */
export function OffersTab({ form, setForm, toggle, onApplied }: Props) {
  const [open, setOpen] = useState<number | null>(null)
  const { data: types = [] } = useQuery(queries.types())
  const type = types.find((one) => one.id === open)

  const show = (typeId: number | null) => {
    setOpen(typeId)
    window.scrollTo({ top: 0 })
  }

  if (type) return <Offering type={type} form={form} setForm={setForm} onBack={() => show(null)} />

  return (
    <>
      <TypesCard onOpen={show} />
      <AddonsCard lateExtras={form.lateExtras} toggle={toggle} />
      <QuestionsCard form={form} setForm={setForm} />
      <StagesCard form={form} setForm={setForm} />
      <WorkKindCard onApplied={onApplied} />
    </>
  )
}
