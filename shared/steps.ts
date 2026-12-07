import { PIPELINE, STATUS_LABEL, type Status } from './status'

/* The working stages of a commission, in the artist's own words. The stages themselves are fixed (every
   commission stores one); what can change is what the five working ones are called, the line clients read
   about each, and whether a stage is used at all. Refining and details are spare stages, off as standard,
   for work that takes more steps. */

export const WORK_STAGES = ['sketch', 'in_progress', 'refining', 'detailing', 'finishing'] as const
export type WorkStage = (typeof WORK_STAGES)[number]

/** The icons a stage can have; the pictures for them are in src/stages/stage-icons.ts. */
export const STAGE_ICON_NAMES = [
  'pencil',
  'paintbrush',
  'brush',
  'palette',
  'pen',
  'layers',
  'sparkles',
  'wand',
  'shapes',
  'mic',
  'music',
  'headphones',
  'waveform',
  'camera',
  'film',
  'feather',
  'text',
  'book',
  'scissors',
  'hammer',
  'wrench',
  'box',
  'package',
] as const

export type StageIcon = (typeof STAGE_ICON_NAMES)[number]

export interface Step {
  /** '' uses the standard name, in the visitor's language. */
  name: string
  /** What clients read on their tracking page at this stage. '' uses the standard text. */
  about: string
  /** Switched off, the stage is left out of the steps. In progress is always on. */
  on: boolean
  /** '' uses the standard icon of the stage. */
  icon: StageIcon | ''
}

export type Steps = Record<WorkStage, Step>

const STANDARD: Step = { name: '', about: '', on: true, icon: '' }
const SPARE: Step = { ...STANDARD, on: false }
export const DEFAULT_STEPS: Steps = {
  sketch: STANDARD,
  in_progress: STANDARD,
  refining: SPARE,
  detailing: SPARE,
  finishing: STANDARD,
}

const isWork = (status: Status): status is WorkStage => (WORK_STAGES as readonly string[]).includes(status)

/** One of the icons on offer, or '' for none. */
const isIcon = (value: unknown): value is StageIcon | '' =>
  value === '' || (STAGE_ICON_NAMES as readonly unknown[]).includes(value)

/** Whatever was sent, as valid steps; anything odd keeps the value it had. */
export function cleanSteps(input: unknown, current: Steps = DEFAULT_STEPS): Steps {
  const data = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const text = (value: unknown, max: number, fallback: string) =>
    typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : fallback
  const steps = { ...DEFAULT_STEPS }
  for (const stage of WORK_STAGES) {
    const step = (data[stage] && typeof data[stage] === 'object' ? data[stage] : {}) as Record<string, unknown>
    steps[stage] = {
      name: text(step.name, 30, current[stage].name),
      about: text(step.about, 200, current[stage].about),
      on: stage === 'in_progress' || (typeof step.on === 'boolean' ? step.on : current[stage].on),
      icon: isIcon(step.icon) ? step.icon : current[stage].icon,
    }
  }

  return steps
}

/**
 * The stages in order, without the ones switched off. A commission that is in a stage that was switched
 * off later keeps it: pass its status and the stage stays in the list.
 */
export function pipelineOf(steps: Steps, keep?: Status): Status[] {
  return PIPELINE.filter((status) => !isWork(status) || steps[status].on || status === keep)
}

/** The artist's own name for a stage, or '' where they kept the standard one. */
export const ownStageName = (status: Status, steps: Steps): string => (isWork(status) ? steps[status].name : '')

/** The artist's own line about a stage for clients, or '' where there is none. */
export const ownStageAbout = (status: Status, steps: Steps): string => (isWork(status) ? steps[status].about : '')

/** The artist's own icon for a stage, or '' for the standard one. */
export const ownStageIcon = (status: Status, steps: Steps): StageIcon | '' => (isWork(status) ? steps[status].icon : '')

/** A stage's name for the dashboard, which is in English. */
export const stageLabel = (status: Status, steps: Steps): string => ownStageName(status, steps) || STATUS_LABEL[status]
