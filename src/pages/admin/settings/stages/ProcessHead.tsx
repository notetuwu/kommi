import { useQuery } from '@tanstack/react-query'
import { type Process, processName } from '../../../../../shared/types'
import { queries } from '../../../../api/queries'
import { Checkbox } from '../../../../ui'

interface Props {
  processes: Process[]
  index: number
  onName: (name: string) => void
  /** Gives a type to this process, taking it from whichever had it; or back to the first. */
  onType: (type: number, on: boolean) => void
}

/** The name of a set of stages, and which commission types go through it. */
export function ProcessHead({ processes, index, onName, onType }: Props) {
  const { data: types = [] } = useQuery(queries.types())
  const process = processes[index]
  const first = index === 0
  /** The set a type follows now, by its index. */
  const holder = (type: number) =>
    Math.max(
      0,
      processes.findIndex((p) => p.types.includes(type)),
    )

  const rest = types.filter((type) => holder(type.id) === 0)

  return (
    <div className="process-head">
      <label className="field">
        <span className="label">Name</span>
        <input
          className="input"
          value={process.name}
          onChange={(e) => onName(e.target.value)}
          placeholder={first ? 'For example: Drawing' : 'For example: 3D model'}
          maxLength={40}
        />
        <span className="muted small">Only you see it.</span>
      </label>
      {first ? (
        <div className="field">
          <span className="label">Used for</span>
          <p className="muted small" style={{ margin: 0 }}>
            Every type that is not given another set of stages
            {rest.length > 0 && <>: {rest.map((type) => type.name).join(', ')}</>}.
          </p>
        </div>
      ) : (
        <fieldset className="type-choice">
          <legend className="label">Used for</legend>
          {types.length === 0 && <span className="muted small">Add commission types first.</span>}
          {types.map((type) => {
            const now = holder(type.id)
            const elsewhere = now !== index && now !== 0

            return (
              <label key={type.id} title={elsewhere ? `Now in ${processName(processes[now], now)}` : undefined}>
                <Checkbox
                  checked={process.types.includes(type.id)}
                  onChange={(e) => onType(type.id, e.target.checked)}
                />
                {type.name}
                {elsewhere && <span className="muted small">({processName(processes[now], now)})</span>}
              </label>
            )
          })}
        </fieldset>
      )}
    </div>
  )
}
