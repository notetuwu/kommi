import { type Process, processOf, type SiteSettings } from '../../shared/types'
import { db } from '../core/db'
import type { Row } from '../core/http'
import { getSettings } from '../site/settings'

/**
 * The process (set of stages) a commission follows, from the name of the type it was ordered as. A type
 * that was renamed or deleted since leaves the commission with the first process.
 */
export function processFor(typeName: string, settings: SiteSettings = getSettings()): Process {
  const { processes } = settings
  if (processes.length < 2) return processes[0]
  const row = db.prepare('SELECT id FROM commission_types WHERE name = ?').get(typeName) as Row | undefined

  return processOf(processes, row?.id as number | undefined)
}
