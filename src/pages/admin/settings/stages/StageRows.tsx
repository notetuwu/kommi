import { STATUS_LABEL, type Step, type Steps, WORK_STAGES, type WorkStage } from '../../../../../shared/types'
import { t } from '../../../../i18n'
import { Switch } from '../../../../ui'
import { StageIconPick } from '../StageIconPick'

/** The five working stages of one process: icon, name, what clients read, and whether it is used. */
export function StageRows({ steps, onChange }: { steps: Steps; onChange: (steps: Steps) => void }) {
  const set = (stage: WorkStage, change: Partial<Step>) =>
    onChange({ ...steps, [stage]: { ...steps[stage], ...change } })
  return (
    <>
      {WORK_STAGES.map((stage) => {
        const step = steps[stage]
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
    </>
  )
}
