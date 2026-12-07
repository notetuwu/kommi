import { cleanSteps, DEFAULT_STEPS, type Steps } from './steps'

/* An artist who offers different kinds of work (drawings and 3D models, say) can give each its own stages.
   A process is one such set of stages; each commission type follows one. The first process is for every
   type that was not given another, so a site with one process works as if there were no processes. */

export interface Process {
  /** Stays the same when the process is renamed; commissions are linked to it through their type. */
  id: string
  /** What the artist calls it, such as "Drawing" or "3D model". Only shown in the dashboard. */
  name: string
  /** The commission types that follow it. Always empty for the first process, which takes all others. */
  types: number[]
  steps: Steps
}

export const MAX_PROCESSES = 6
export const MAIN_PROCESS = 'main'

export const DEFAULT_PROCESSES: Process[] = [{ id: MAIN_PROCESS, name: '', types: [], steps: DEFAULT_STEPS }]

const ID = /^[a-z0-9-]{1,24}$/

/**
 * Whatever was sent, as a valid list of processes. There is always at least one, the first takes no types
 * of its own, and a type belongs to the first process that lists it. `steps` is what sites saved before
 * there were processes: it becomes the first one.
 */
export function cleanProcesses(input: unknown, steps?: unknown): Process[] {
  const list = Array.isArray(input) ? input : [{ id: MAIN_PROCESS, name: '', types: [], steps }]
  const taken = new Set<number>()
  const ids = new Set<string>()
  const processes: Process[] = []
  for (const raw of list.slice(0, MAX_PROCESSES)) {
    const data = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
    let id = typeof data.id === 'string' && ID.test(data.id) ? data.id : `p${processes.length + 1}`
    while (ids.has(id)) id = `${id}-2`
    ids.add(id)

    const types = processes.length
      ? (Array.isArray(data.types) ? data.types : []).filter(
          (type): type is number => Number.isInteger(type) && type > 0 && !taken.has(type),
        )
      : []

    for (const type of types) taken.add(type)
    const name = typeof data.name === 'string' ? data.name.replace(/\s+/g, ' ').trim().slice(0, 40) : ''

    processes.push({ id, name, types: [...new Set(types)], steps: cleanSteps(data.steps) })
  }

  return processes.length ? processes : DEFAULT_PROCESSES
}

/** The process a commission type follows: the one that lists it, or the first. */
export function processOf(processes: Process[], typeId: number | null | undefined): Process {
  return (typeId && processes.find((process) => process.types.includes(typeId))) || processes[0]
}

/** A process by its id, or the first where there is none of that id (it was removed since). */
export function processById(processes: Process[], id: string | undefined): Process {
  return processes.find((process) => process.id === id) ?? processes[0]
}

/** A process's name for the dashboard; the first may have none. */
export const processName = (process: Process, index: number): string =>
  process.name || (index === 0 ? 'Standard' : `Process ${index + 1}`)
