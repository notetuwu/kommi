import { ListOrdered } from 'lucide-react'
import { processName, processOf, stageLabel } from '../../../../../shared/types'
import { Choice, type LookProps } from '../LookParts'

/** The working stages, in the order a commission goes through them. */
const STAGES = ['sketch', 'in_progress', 'refining', 'detailing', 'finishing'] as const

/** On a type's page: which set of stages its commissions go through, and what those stages are. */
export function OfferingStages({ typeId, form, setForm }: LookProps & { typeId: number }) {
  const stages = processOf(form.processes, typeId)

  /** Gives this type another set of stages. The first set is for every type that is in no other. */
  const pick = (id: string) =>
    setForm((f) => ({
      ...f,
      processes: f.processes.map((process, index) => {
        const others = process.types.filter((one) => one !== typeId)
        return { ...process, types: process.id === id && index > 0 ? [...others, typeId] : others }
      }),
    }))

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <ListOrdered /> Stages
        </h3>
      </div>
      {form.processes.length > 1 && (
        <div>
          <Choice
            label="Stages"
            value={stages.id}
            onPick={pick}
            options={form.processes.map((process, index) => [process.id, processName(process, index)])}
          />
        </div>
      )}
      <p className="muted small">
        A commission of this type goes through: In queue
        {STAGES.filter((stage) => stages.steps[stage].on)
          .map((stage) => ` → ${stageLabel(stage, stages.steps)}`)
          .join('')}{' '}
        → Completed. The stages themselves are edited under Stages, below the list of your types.
      </p>
    </div>
  )
}
