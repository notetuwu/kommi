import {
  cleanProcesses,
  cleanQuestions,
  kindSteps,
  MAIN_PROCESS,
  MAX_PROCESSES,
  type Process,
  type SiteSettings,
  type WorkKind,
} from '../../shared/types'
import { db } from '../core/db'
import type { Row } from '../core/http'

/**
 * How a kind of work is taken on. fresh: a site being set up, whose starter types are replaced. replace:
 * the site switches to this kind; its types are added next to the site's own. add: the site offers this
 * kind as well, as a process of its own for its types, with its questions asked only for them.
 */
export type KindMode = 'fresh' | 'replace' | 'add'

/** The kind's types, added where the site has none of that name, and the ids of all of them. */
function addTypes(kind: WorkKind, fresh: boolean): number[] {
  const add = db.prepare('INSERT INTO commission_types (name, description, price, sort) VALUES (?, ?, ?, ?)')
  return db.transaction(() => {
    if (fresh) db.prepare('DELETE FROM commission_types').run()
    const existing = db.prepare('SELECT id, name FROM commission_types').all() as Row[]
    let sort = ((db.prepare('SELECT COALESCE(MAX(sort), 0) AS s FROM commission_types').get() as Row).s as number) + 1

    return kind.types.map((type) => {
      const same = existing.find((row) => String(row.name).toLowerCase() === type.name.toLowerCase())
      if (same) return same.id as number

      return Number(add.run(type.name, type.description, type.price, sort++).lastInsertRowid)
    })
  })()
}

/** Whether another process can be added for a kind, without going over the limit. */
export const roomForKind = (settings: SiteSettings, kind: WorkKind) =>
  settings.processes.some((process) => process.id === kind.key) || settings.processes.length < MAX_PROCESSES

/** Applies a kind of work: its commission types, questions, stages and, unless added, its heading. */
export function applyWorkKind(settings: SiteSettings, kind: WorkKind, mode: KindMode): SiteSettings {
  const steps = kindSteps(kind)
  const typeIds = addTypes(kind, mode === 'fresh')

  if (mode !== 'add')
    return {
      ...settings,
      heroTitle: kind.heroTitle,
      questions: cleanQuestions(kind.questions),
      processes: cleanProcesses([{ id: MAIN_PROCESS, name: kind.name, types: [], steps }]),
    }

  // The kind's types leave whichever process they followed, and follow the kind's own.
  const own: Process = { id: kind.key, name: kind.name, types: typeIds, steps }
  const others = settings.processes
    .filter((process) => process.id !== kind.key)
    .map((process) => ({ ...process, types: process.types.filter((id) => !typeIds.includes(id)) }))
  const asked = new Set(settings.questions.map((q) => q.label.toLowerCase()))
  const at = settings.processes.findIndex((process) => process.id === kind.key)
  const processes = at > 0 ? [...others.slice(0, at), own, ...others.slice(at)] : [...others, own]

  return {
    ...settings,
    questions: cleanQuestions([
      ...settings.questions,
      ...kind.questions.filter((q) => !asked.has(q.label.toLowerCase())).map((q) => ({ ...q, types: typeIds })),
    ]),
    processes: cleanProcesses(processes),
  }
}
