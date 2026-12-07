// What the Stream page of the dashboard is told: the layouts, the queue, and the piece on stream.
import type { StreamAdmin } from '../../shared/types'
import type { Row } from '../core/http'
import { allLayouts, pickCurrent, previewOf, streamData } from './stream'
import { currentId, streamQueue } from './stream-queue'

/** Whether the piece on stream has a preview picture that may be shown. */
function previewState(current: Row | null): StreamAdmin['preview'] {
  if (!current) return 'nothing'
  if (!current.stream_show) return 'hidden'

  return previewOf(current.id) ? 'ok' : 'empty'
}

export function streamAdmin(site: string): StreamAdmin {
  const current = pickCurrent()

  return {
    layouts: allLayouts(),
    currentId: currentId(),
    preview: previewState(current),
    showing: current && { id: current.id, title: current.title },
    queue: streamQueue(),
    data: streamData(site),
  }
}
