import type { StreamBlock } from '../../../../../shared/types'

/** Where something dragged in the list is let go: above or below a row, or into a folder. */
export interface Drop {
  /** A block, or a group written as "group:id". */
  target: string
  where: 'above' | 'below' | 'inside'
}

export const groupKey = (id: string) => `group:${id}`
const groupOf = (key: string) => (key.startsWith('group:') ? key.slice(6) : '')

/** The list from front to back, with the members of each group next to each other. */
export function frontFirst(blocks: StreamBlock[]): StreamBlock[] {
  const front = [...blocks].reverse()
  return front.flatMap((block, index) => {
    if (!block.group) return [block]
    const first = front.findIndex((b) => b.group === block.group) === index

    return first ? front.filter((b) => b.group === block.group) : []
  })
}

/** The blocks after something in the list was dragged elsewhere. */
export function dropped(blocks: StreamBlock[], dragged: string, { target, where }: Drop): StreamBlock[] {
  if (dragged === target) return blocks
  const wholeGroup = groupOf(dragged)
  const moving = frontFirst(blocks).filter((b) => (wholeGroup ? b.group === wholeGroup : b.id === dragged))
  const rest = frontFirst(blocks).filter((b) => !moving.includes(b))
  const overGroup = groupOf(target)
  const over = rest.find((b) => b.id === target)
  // A folder was dropped on itself, or on something inside it.
  if (!over && !rest.some((b) => overGroup && b.group === overGroup)) return blocks

  /** The group it ends up in. Folders do not go into folders. */
  const intoFolder = where === 'inside' ? overGroup : ''
  const group = wholeGroup || (overGroup ? intoFolder : (over?.group ?? ''))
  const placed = moving.map((b) => ({ ...b, group }))
  // Next to a folder, or next to a row in it while a whole folder is moved, means outside of that folder.
  const around = overGroup || (wholeGroup && over?.group) || ''
  const alone = over ? [over] : []
  const members = around ? rest.filter((b) => b.group === around) : alone
  const first = rest.indexOf(members[0])
  const at = where === 'above' || where === 'inside' ? first : first + members.length

  return [...rest.slice(0, at), ...placed, ...rest.slice(at)].reverse()
}
