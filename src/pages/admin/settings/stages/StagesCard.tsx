import { ListOrdered, Plus, Trash2, Wand2 } from 'lucide-react'
import { useState } from 'react'
import {
  DEFAULT_STEPS,
  kindSteps,
  MAX_PROCESSES,
  type Process,
  processName,
  WORK_KINDS,
} from '../../../../../shared/types'
import { Button, Dropdown } from '../../../../ui'
import type { LookProps } from '../LookParts'
import { ProcessHead } from './ProcessHead'
import { StageRows } from './StageRows'

const newId = () => `p${Math.random().toString(36).slice(2, 8)}`

/**
 * The stages a commission goes through. Most artists need one set; one who offers different kinds of work
 * (drawings and 3D models, say) can give some types a set of their own, picked under the tabs.
 */
export function StagesCard({ form, setForm }: LookProps) {
  const { processes } = form
  const [picked, setPicked] = useState(0)
  const index = Math.min(picked, processes.length - 1)
  const process = processes[index]
  const several = processes.length > 1

  const setAll = (next: Process[]) => setForm((f) => ({ ...f, processes: next }))
  const change = (at: number, part: Partial<Process>) =>
    setForm((f) => ({ ...f, processes: f.processes.map((p, i) => (i === at ? { ...p, ...part } : p)) }))
  const add = () => {
    setAll([...processes, { id: newId(), name: '', types: [], steps: DEFAULT_STEPS }])
    setPicked(processes.length)
  }

  const remove = () => {
    if (!window.confirm(`Remove "${processName(process, index)}"? Its types go through the first set of stages again.`))
      return

    setAll(processes.filter((_, i) => i !== index))
    setPicked(index - 1)
  }

  const giveType = (type: number, on: boolean) =>
    setForm((f) => ({
      ...f,
      processes: f.processes.map((p, i) => ({
        ...p,
        types: [...p.types.filter((id) => id !== type), ...(on && i === index ? [type] : [])],
      })),
    }))

  const fillFrom = (key: string) => {
    const kind = WORK_KINDS.find((k) => k.key === key)
    if (!kind) return
    const named = Object.values(process.steps).some((step) => step.name || step.about)
    if (named && !window.confirm(`Replace these stages with the ones for ${kind.name}?`)) return
    change(index, { steps: kindSteps(kind), name: process.name || kind.name })
  }

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <ListOrdered /> Stages
        </h3>
        <Dropdown
          label="Fill in stages for a kind of work"
          icon={Wand2}
          compact
          value=""
          options={[
            { value: '', name: 'Fill in for…' },
            ...WORK_KINDS.map((kind) => ({ value: kind.key, name: kind.name })),
          ]}
          onPick={fillFrom}
        />
      </div>
      <p className="muted small">
        The steps a commission goes through between the queue and done. Name them after how you work (for example
        Lineart, Colour, Shading, or Recording, Mixing, Mastering) and say what clients should expect at each. Leave a
        box empty to keep the standard wording, which is shown in each visitor's language.
      </p>

      {several && (
        <div className="process-tabs">
          <fieldset className="segmented" aria-label="Sets of stages">
            {processes.map((p, i) => (
              <button key={p.id} type="button" aria-pressed={i === index} onClick={() => setPicked(i)}>
                {processName(p, i)}
                {i > 0 && <span className="count">{p.types.length}</span>}
              </button>
            ))}
          </fieldset>
          {processes.length < MAX_PROCESSES && (
            <Button variant="ghost" size="sm" onClick={add}>
              <Plus /> Add a set
            </Button>
          )}
        </div>
      )}
      {several && (
        <ProcessHead processes={processes} index={index} onName={(name) => change(index, { name })} onType={giveType} />
      )}

      <StageRows steps={process.steps} onChange={(steps) => change(index, { steps })} />

      <p className="muted small">
        A stage that is switched off is skipped. A commission already in it stays there until you move it on.
      </p>
      {several ? (
        index > 0 && (
          <div className="row">
            <Button variant="ghost" size="sm" onClick={remove}>
              <Trash2 /> Remove this set
            </Button>
          </div>
        )
      ) : (
        <div className="process-more">
          <span className="muted small">
            Offer different kinds of work, such as drawings and 3D models? Give some of your types their own stages.
          </span>
          <Button variant="secondary" size="sm" onClick={add}>
            <Plus /> Add another set of stages
          </Button>
        </div>
      )}
    </div>
  )
}
