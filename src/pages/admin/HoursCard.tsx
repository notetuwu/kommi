import type { TypeHours } from '../../../shared/types'
import { BarList, ChartCard, DataTable } from '../../charts'
import { duration } from '../../duration'
import { money } from '../../lib'

const perHour = (t: TypeHours) => Math.round(t.earned / (t.seconds / 3600))

/** What an hour of work brought in, per commission type. Shown once any finished commission has work time. */
export function HoursCard({ hours, currency }: { hours: TypeHours[]; currency: string }) {
  if (!hours.length) return null
  return (
    <ChartCard
      title="Earned per hour"
      subtitle="Finished commissions with work time, by type"
      chart={
        <BarList
          data={hours.map((t) => ({
            name: t.name,
            value: perHour(t),
            note: `${duration(t.seconds)} in ${t.count} ${t.count === 1 ? 'commission' : 'commissions'}`,
          }))}
          format={(v) => money(v, currency)}
        />
      }
      table={
        <DataTable
          head={['Type', 'Commissions', 'Time', 'Per hour']}
          rows={hours.map((t) => [t.name, t.count, duration(t.seconds), money(perHour(t), currency)])}
        />
      }
    />
  )
}
