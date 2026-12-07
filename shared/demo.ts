import { PIPELINE, type Status } from './status'

/** The example card at the top of the home page, shown while there are no pictures in the gallery. */
export interface DemoCard {
  /** The stage the example stands at. */
  status: Status
  /** The tag at its top; '' shows the name of that stage. */
  tag: string
  /** '' shows the standard title and line, in each visitor's language. */
  title: string
  text: string
}

export const DEFAULT_DEMO: DemoCard = { status: 'in_progress', tag: '', title: '', text: '' }

/** Whatever was sent, as a valid card; anything odd keeps the value it had. */
export function cleanDemo(input: unknown, current: DemoCard = DEFAULT_DEMO): DemoCard {
  const data = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const text = (value: unknown, max: number, fallback: string) =>
    typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : fallback

  return {
    status: PIPELINE.includes(data.status as Status) ? (data.status as Status) : current.status,
    tag: text(data.tag, 30, current.tag),
    title: text(data.title, 60, current.title),
    text: text(data.text, 200, current.text),
  }
}
