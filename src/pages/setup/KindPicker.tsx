import { WORK_KINDS } from '../../../shared/types'

/** "What do you make?": a tile per kind of work, each a starting point for types, questions and stages. */
export function KindPicker({ value, onPick }: { value: string; onPick: (key: string) => void }) {
  return (
    <div className="kind-tiles">
      {WORK_KINDS.map((kind) => (
        <button
          key={kind.key}
          type="button"
          className="kind-tile"
          aria-pressed={value === kind.key}
          onClick={() => onPick(kind.key)}
        >
          <strong>{kind.name}</strong>
          <span className="muted small">{kind.about}</span>
        </button>
      ))}
    </div>
  )
}
