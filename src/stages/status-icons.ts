import {
  Ban,
  CircleCheck,
  Hourglass,
  Inbox,
  Layers,
  type LucideIcon,
  Paintbrush,
  PencilLine,
  Sparkles,
  Wand,
} from 'lucide-react'
import type { Status } from '../../shared/types'

/** The standard icon of each stage. A site can pick its own for the working stages (src/stages/stage-icons.ts). */
export const STATUS_ICON: Record<Status, LucideIcon> = {
  requested: Inbox,
  queued: Hourglass,
  sketch: PencilLine,
  in_progress: Paintbrush,
  refining: Layers,
  detailing: Wand,
  finishing: Sparkles,
  completed: CircleCheck,
  declined: Ban,
  cancelled: Ban,
}
