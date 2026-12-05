import { useState } from 'react'
import { STAGE_ICON_NAMES, type StageIcon, type WorkStage } from '../../../../shared/types'
import { STAGE_ICONS } from '../../../stage-icons'
import { STATUS_ICON } from '../../../status-icons'

/** The icon of a stage: a button showing it, which opens the icons to pick from. */
export function StageIconPick({
  stage,
  value,
  disabled,
  onPick,
}: {
  stage: WorkStage
  value: StageIcon | ''
  disabled: boolean
  onPick: (icon: StageIcon | '') => void
}) {
  const [open, setOpen] = useState(false)
  const Current = value ? STAGE_ICONS[value] : STATUS_ICON[stage]
  const Standard = STATUS_ICON[stage]
  return (
    <div className="field step-icon">
      <span className="label">Icon</span>
      <button
        type="button"
        className="input step-icon-button"
        aria-expanded={open}
        aria-label="Pick an icon"
        disabled={disabled}
        onClick={() => setOpen(!open)}
      >
        <Current />
      </button>
      {open && (
        <div className="step-icon-grid" role="listbox" aria-label="Icons">
          <button
            type="button"
            role="option"
            aria-selected={value === ''}
            title="The standard icon"
            onClick={() => {
              onPick('')
              setOpen(false)
            }}
          >
            <Standard />
          </button>
          {STAGE_ICON_NAMES.map((name) => {
            const Icon = STAGE_ICONS[name]
            return (
              <button
                key={name}
                type="button"
                role="option"
                aria-selected={value === name}
                title={name}
                onClick={() => {
                  onPick(name)
                  setOpen(false)
                }}
              >
                <Icon />
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
