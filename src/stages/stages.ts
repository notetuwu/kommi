import { useQuery } from '@tanstack/react-query'
import type { LucideIcon } from 'lucide-react'
import {
  DEFAULT_PROCESSES,
  ownStageAbout,
  ownStageIcon,
  ownStageName,
  pipelineOf,
  processById,
  type Status,
  type Steps,
  stageLabel,
} from '../../shared/types'
import { queries } from '../api/queries'
import { t } from '../i18n'
import { STAGE_ICONS } from './stage-icons'
import { STATUS_ICON } from './status-icons'

/** The stages of one set of steps, named for every page and for the dashboard. */
export function stagesOf(steps: Steps) {
  return {
    /** For every page: the artist's own name, or the standard one in the visitor's language. */
    name: (status: Status) => ownStageName(status, steps) || t(`common.status.${status}`),
    /** For the dashboard, which is in English. */
    label: (status: Status) => stageLabel(status, steps),
    /** What clients read at a stage: the artist's own line, nothing for a renamed stage, or the standard text. */
    about: (status: Status) =>
      ownStageAbout(status, steps) || (ownStageName(status, steps) ? '' : t(`track.blurb.${status}`)),
    pipeline: (keep?: Status) => pipelineOf(steps, keep),
    /** The stage's icon: the artist's choice, or the standard one. */
    icon: (status: Status): LucideIcon => {
      const own = ownStageIcon(status, steps)
      return own ? STAGE_ICONS[own] : STATUS_ICON[status]
    },
  }
}

/** Every process (set of stages) of the site; see shared/processes.ts. */
export const useProcesses = () => useQuery(queries.site()).data?.settings.processes ?? DEFAULT_PROCESSES

/**
 * The stages as this site names them, for one process: pass a commission's `process`. Without one, the
 * first process's, which is what every type follows unless it was given another.
 */
export function useStages(process?: string) {
  return stagesOf(processById(useProcesses(), process).steps)
}
