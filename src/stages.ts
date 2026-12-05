import { useQuery } from '@tanstack/react-query'
import type { LucideIcon } from 'lucide-react'
import {
  DEFAULT_STEPS,
  ownStageAbout,
  ownStageIcon,
  ownStageName,
  pipelineOf,
  type Status,
  stageLabel,
} from '../shared/types'
import { queries } from './api/queries'
import { t } from './i18n'
import { STAGE_ICONS } from './stage-icons'
import { STATUS_ICON } from './status-icons'

/**
 * The stages as this site names them. `name` is for every page (the artist's own name, or the standard
 * one in the visitor's language), `label` for the dashboard, which is in English.
 */
export function useStages() {
  const steps = useQuery(queries.site()).data?.settings.steps ?? DEFAULT_STEPS
  return {
    name: (status: Status) => ownStageName(status, steps) || t(`common.status.${status}`),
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
