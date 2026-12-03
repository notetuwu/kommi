import { PIPELINE, STATUS_LABEL, type StreamData } from '../../shared/types'

/** How far a piece is, from 0 to 1. */
export const progressOf = (data: StreamData): number =>
  data.current ? Math.max(0, PIPELINE.indexOf(data.current.status)) / (PIPELINE.length - 1) : 0

/** Puts the live values into a text. Anything unknown is left as typed, so a typo is easy to spot. */
export function fillValues(text: string, data: StreamData): string {
  const { current } = data
  const values: Record<string, string> = {
    title: current?.title ?? '',
    client: current?.client ?? '',
    type: current?.typeName ?? '',
    status: current ? STATUS_LABEL[current.status] : '',
    percent: `${Math.round(progressOf(data) * 100)}%`,
    artist: data.artist,
    open: data.open ? 'open' : 'closed',
    slots: data.slotsLeft === null ? '' : String(data.slotsLeft),
    queue: String(data.queue.length),
    site: data.site.replace(/^https?:[/][/]/, ''),
  }
  return text.replace(/[{](\w+)[}]/g, (whole, name: string) => (Object.hasOwn(values, name) ? values[name] : whole))
}

/** Stands in for a current piece while there is none, so the editor is never empty. */
export const withSample = (data: StreamData): StreamData => ({
  ...data,
  current: data.current ?? {
    title: 'Sample piece',
    client: 'Alex',
    typeName: 'Sketch',
    status: 'in_progress',
    previewId: null,
  },
  queue: data.queue.length
    ? data.queue
    : [
        { label: 'Sample piece', status: 'in_progress', current: true },
        { label: 'Another one', status: 'queued', current: false },
      ],
})
