import type { StreamBlock } from '../../../../shared/types'

const GRID = 10
/** This close, blocks jump to the middle or the edge. */
const NEAR = 14

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

const grid = (value: number) => Math.round(value / GRID) * GRID

function along(position: number, length: number, total: number): number {
  for (const target of [0, (total - length) / 2, total - length])
    if (Math.abs(position - target) < NEAR) return Math.round(target)
  return grid(position)
}

/** The rectangle around several blocks. */
export function around(blocks: Rect[]): Rect {
  const x = Math.min(...blocks.map((b) => b.x))
  const y = Math.min(...blocks.map((b) => b.y))
  const right = Math.max(...blocks.map((b) => b.x + b.w))
  const bottom = Math.max(...blocks.map((b) => b.y + b.h))
  return { x, y, w: right - x, h: bottom - y }
}

/** Where blocks go when dragged by this much. They keep their distances; `free` skips the lining up. */
export function moved(
  blocks: StreamBlock[],
  right: number,
  down: number,
  canvas: { width: number; height: number },
  free: boolean,
) {
  const all = around(blocks)
  const dx = free ? Math.round(right) : along(all.x + right, all.w, canvas.width) - all.x
  const dy = free ? Math.round(down) : along(all.y + down, all.h, canvas.height) - all.y
  return new Map(blocks.map((b) => [b.id, { x: b.x + dx, y: b.y + dy }]))
}

/** The size of a block whose corner is dragged by this much. */
export function resized(block: StreamBlock, right: number, down: number, free: boolean) {
  const w = block.w + right
  const h = block.h + down
  const size = free
    ? { w: Math.round(w), h: Math.round(h) }
    : { w: grid(block.x + w) - block.x, h: grid(block.y + h) - block.y }
  return new Map([[block.id, { w: Math.max(GRID, size.w), h: Math.max(GRID, size.h) }]])
}

export const touches = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

/** Blocks moved and stretched so that the rectangle around them becomes another one. Lettering keeps its size. */
export function fitted(blocks: StreamBlock[], to: Rect): Map<string, Rect> {
  const from = around(blocks)
  const across = to.w / from.w
  const down = to.h / from.h
  return new Map(
    blocks.map((b) => {
      const x = Math.round(to.x + (b.x - from.x) * across)
      const y = Math.round(to.y + (b.y - from.y) * down)
      return [b.id, { x, y, w: Math.max(GRID, Math.round(b.w * across)), h: Math.max(GRID, Math.round(b.h * down)) }]
    }),
  )
}
