export const STATUSES = [
  'requested',
  'queued',
  'sketch',
  'in_progress',
  'refining',
  'detailing',
  'finishing',
  'completed',
  'declined',
  'cancelled',
] as const

export type Status = (typeof STATUSES)[number]

/** The happy path, in order. */
export const PIPELINE: Status[] = [
  'requested',
  'queued',
  'sketch',
  'in_progress',
  'refining',
  'detailing',
  'finishing',
  'completed',
]

/** Accepted and not finished yet. */
export const ACTIVE: Status[] = ['queued', 'sketch', 'in_progress', 'refining', 'detailing', 'finishing']

export const STATUS_LABEL: Record<Status, string> = {
  requested: 'Requested',
  queued: 'In queue',
  sketch: 'Sketch',
  in_progress: 'In progress',
  refining: 'Refining',
  detailing: 'Details',
  finishing: 'Final touches',
  completed: 'Completed',
  declined: 'Declined',
  cancelled: 'Cancelled',
}
