import type { StreamBlock } from '../../../../../shared/types'
import { around, fitted, type Rect } from './snap'

/** The sides and corners that can be dragged, as on a compass. */
export const EDGES = ['n', 'e', 's', 'w', 'ne', 'se', 'sw', 'nw'] as const
export type Edge = (typeof EDGES)[number]

const GRID = 10
const NEAR = 14
const MIN = 20

interface Options {
  canvas: { width: number; height: number }
  /** Skips the lining up. */
  free: boolean
  /** Keeps the proportions. */
  even: boolean
}

/** A border lines up with the fine grid, and with the edges and the middle of the canvas. */
function line(value: number, total: number, free: boolean): number {
  if (free) return Math.round(value)
  for (const target of [0, total / 2, total]) if (Math.abs(value - target) < NEAR) return Math.round(target)

  return Math.round(value / GRID) * GRID
}

/** The rectangle after dragging one of its sides or corners. The opposite side stays where it is. */
export function stretched(from: Rect, edge: Edge, right: number, down: number, { canvas, free, even }: Options): Rect {
  const has = (side: string) => edge.includes(side)
  let left = from.x
  let top = from.y
  let end = from.x + from.w
  let bottom = from.y + from.h
  if (has('w')) left = Math.min(line(left + right, canvas.width, free), end - MIN)
  if (has('e')) end = Math.max(line(end + right, canvas.width, free), left + MIN)
  if (has('n')) top = Math.min(line(top + down, canvas.height, free), bottom - MIN)
  if (has('s')) bottom = Math.max(line(bottom + down, canvas.height, free), top + MIN)
  const to = { x: left, y: top, w: end - left, h: bottom - top }
  if (!even || edge.length === 1) return to
  // Whichever way it was dragged further decides, so it follows the hand.
  const factors = [to.w / from.w, to.h / from.h]
  const factor = Math.abs(factors[0] - 1) > Math.abs(factors[1] - 1) ? factors[0] : factors[1]
  const w = Math.round(from.w * factor)
  const h = Math.round(from.h * factor)

  return { x: has('w') ? from.x + from.w - w : from.x, y: has('n') ? from.y + from.h - h : from.y, w, h }
}

/** Several blocks resized as one. Corners scale everything in them, the sides only stretch. */
export function resizedBlocks(
  blocks: StreamBlock[],
  edge: Edge,
  right: number,
  down: number,
  options: Options,
): Map<string, Partial<StreamBlock>> {
  const from = around(blocks)
  const corner = edge.length === 2
  if (blocks.length === 1) return new Map([[blocks[0].id, stretched(from, edge, right, down, options)]])
  const to = stretched(from, edge, right, down, { ...options, even: corner })
  const places = fitted(blocks, to)
  if (!corner) return places
  const factor = to.w / from.w
  const scale = (value: number, min = 0) => Math.max(min, Math.round(value * factor))

  return new Map(
    blocks.map((b) => [
      b.id,
      {
        ...places.get(b.id),
        size: scale(b.size, 8),
        padding: scale(b.padding),
        radius: scale(b.radius),
        border: b.border ? scale(b.border, 1) : 0,
      },
    ]),
  )
}
