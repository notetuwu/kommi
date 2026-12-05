import {
  cleanQuestions,
  cleanSteps,
  DEFAULT_STEPS,
  type SiteSettings,
  WORK_STAGES,
  type WorkKind,
} from '../shared/types'
import { db } from './db'
import type { Row } from './http'

/**
 * Applies a kind of work: its questions, stage names and heading, and its commission types. `fresh` is for
 * a site being set up, whose starter types are replaced; otherwise the kind's types are added next to the
 * site's own, skipping any with a name it already has.
 */
export function applyWorkKind(settings: SiteSettings, kind: WorkKind, fresh: boolean): SiteSettings {
  const steps = { ...DEFAULT_STEPS }
  for (const stage of WORK_STAGES) steps[stage] = { ...DEFAULT_STEPS[stage], ...kind.steps[stage] }
  const add = db.prepare('INSERT INTO commission_types (name, description, price, sort) VALUES (?, ?, ?, ?)')
  db.transaction(() => {
    if (fresh) db.prepare('DELETE FROM commission_types').run()
    const names = (db.prepare('SELECT name FROM commission_types').all() as Row[]).map((r) =>
      String(r.name).toLowerCase(),
    )
    let sort = ((db.prepare('SELECT COALESCE(MAX(sort), 0) AS s FROM commission_types').get() as Row).s as number) + 1
    for (const type of kind.types) {
      if (names.includes(type.name.toLowerCase())) continue
      add.run(type.name, type.description, type.price, sort++)
    }
  })()
  return {
    ...settings,
    heroTitle: kind.heroTitle,
    questions: cleanQuestions(kind.questions),
    steps: cleanSteps(steps),
  }
}
