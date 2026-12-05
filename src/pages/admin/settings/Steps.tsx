import { ListOrdered } from 'lucide-react'
import { STATUS_LABEL, type Step, WORK_STAGES, type WorkStage } from '../../../../shared/types'
import { t } from '../../../i18n'
import { Switch } from '../../../ui'
import type { LookProps } from './LookParts'
import { StageIconPick } from './StageIconPick'

/** What the working stages are called, what clients read at each, and which are used. */
export function StepsCard({ form, setForm }: LookProps) {
  const set = (stage: WorkStage, change: Partial<Step>) =>
    setForm((f) => ({ ...f, steps: { ...f.steps, [stage]: { ...f.steps[stage], ...change } } }))

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <ListOrdered /> Stages
        </h3>
      </div>
      <p className="muted small">
        The steps a commission goes through between the queue and done. Name them after how you work (for example
        Lineart, Colour, Shading, or Recording, Mixing, Mastering) and say what clients should expect at each. Leave a
        box empty to keep the standard wording, which is shown in each visitor's language. The example card at the top
        of your home page shows them too.
      </p>
      {WORK_STAGES.map((stage) => {
        const step = form.steps[stage]
        return (
          <div key={stage} className={`step-row ${step.on ? '' : 'off'}`}>
            <div className="step-fields">
              <StageIconPick
                stage={stage}
                value={step.icon}
                disabled={!step.on}
                onPick={(icon) => set(stage, { icon })}
              />
              <label className="field">
                <span className="label">Name</span>
                <input
                  className="input"
                  value={step.name}
                  onChange={(e) => set(stage, { name: e.target.value })}
                  placeholder={STATUS_LABEL[stage]}
                  maxLength={30}
                  disabled={!step.on}
                />
              </label>
              <label className="field">
                <span className="label">What clients read</span>
                <input
                  className="input"
                  value={step.about}
                  onChange={(e) => set(stage, { about: e.target.value })}
                  placeholder={step.name ? 'Nothing extra' : t(`track.blurb.${stage}`)}
                  maxLength={200}
                  disabled={!step.on}
                />
              </label>
            </div>
            {stage === 'in_progress' ? (
              <span className="muted small step-always">Always used</span>
            ) : (
              <Switch checked={step.on} onChange={(on) => set(stage, { on })} title="Used" />
            )}
          </div>
        )
      })}
      <p className="muted small">
        A stage that is switched off is skipped. A commission already in it stays there until you move it on.
      </p>
    </div>
  )
}
