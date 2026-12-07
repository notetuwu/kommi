import { useQuery } from '@tanstack/react-query'
import { queries } from '../../../../api/queries'
import { Checkbox } from '../../../../ui'

interface Props {
  /** The ids of the chosen types. None means all of them. */
  value: number[]
  onChange: (types: number[]) => void
}

/** Which commission types an extra or a question is for. */
export function TypeChoice({ value, onChange }: Props) {
  const { data: types = [] } = useQuery(queries.types())
  if (!types.length) return null

  return (
    <fieldset className="type-choice">
      <legend className="label">For which types</legend>
      <label>
        <Checkbox checked={value.length === 0} onChange={() => onChange([])} />
        All types
      </label>
      {types.map((type) => (
        <label key={type.id}>
          <Checkbox
            checked={value.includes(type.id)}
            onChange={(e) => onChange(e.target.checked ? [...value, type.id] : value.filter((id) => id !== type.id))}
          />
          {type.name}
        </label>
      ))}
    </fieldset>
  )
}
