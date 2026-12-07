import { PIPELINE, STATUS_LABEL, type Status, type StreamBlock, type StreamData } from '../../shared/types'

/** The stages the site uses, in order. */
export const stagesOf = (data: StreamData): Status[] => data.stages ?? PIPELINE

/** How far a piece is, from 0 to 1. */
export const progressOf = (data: StreamData): number =>
  data.current ? Math.max(0, stagesOf(data).indexOf(data.current.status)) / (stagesOf(data).length - 1) : 0

/** What a stage is called: the layout's word for it, the site's name for it, or the standard one. */
export const stageName = (data: StreamData, status: Status): string =>
  data.words?.[status] || data.names?.[status] || STATUS_LABEL[status]

const put = (text: string, values: Record<string, string>) =>
  text.replace(/[{](\w+)[}]/g, (whole, name: string) => (Object.hasOwn(values, name) ? values[name] : whole))

export interface QueueLine {
  left: string
  right: string
  current: boolean
}

/** The lines of a queue block. */
export function queueLines(block: StreamBlock, data: StreamData): QueueLine[] {
  if (block.source === 'own')
    return block.text
      .split('\n')
      .filter((line) => line.trim())
      .slice(0, block.count)
      .map((line) => {
        const [left, ...right] = line.split('|')
        return { left: left.trim(), right: right.join('|').trim(), current: false }
      })

  return data.queue
    .filter((entry) => block.source === 'all' || (entry.status === 'queued') === (block.source === 'waiting'))
    .slice(0, block.count)
    .map((entry, i) => {
      const values = {
        place: String(i + 1),
        title: entry.title,
        client: entry.client,
        type: entry.typeName,
        status: stageName(data, entry.status),
      }
      return { left: put(block.left, values), right: put(block.right, values), current: entry.current }
    })
}

/** Puts the live values into a text. Anything unknown is left as typed, so a typo is easy to spot. */
export function fillValues(text: string, data: StreamData): string {
  const { current } = data
  const values: Record<string, string> = {
    title: current?.title ?? '',
    client: current?.client ?? '',
    type: current?.typeName ?? '',
    status: current ? stageName(data, current.status) : '',
    percent: `${Math.round(progressOf(data) * 100)}%`,
    artist: data.artist,
    open: data.open ? 'open' : 'closed',
    slots: data.slotsLeft === null ? '' : String(data.slotsLeft),
    queue: String(data.queue.length),
    site: data.site.replace(/^https?:[/][/]/, ''),
  }

  return put(text, values)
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
        { title: 'Sample piece', client: 'Alex', typeName: 'Sketch', status: 'in_progress', current: true },
        { title: 'Another one', client: 'Robin', typeName: 'Full render', status: 'queued', current: false },
      ],
})
