import { useQuery } from '@tanstack/react-query'
import { DEFAULT_STEPS, ownStageAbout, ownStageName, pipelineOf, type Status, stageLabel } from '../shared/types'
import { queries } from './api/queries'
import { t } from './i18n'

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
  }
}
