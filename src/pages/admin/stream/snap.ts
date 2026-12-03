import { STREAM_HEIGHT, STREAM_WIDTH, type StreamBlock } from '../../../../shared/types'

const GRID = 10
/** This close, a block jumps to the middle or the edge. */
const NEAR = 14

const grid = (value: number) => Math.round(value / GRID) * GRID

function along(position: number, length: number, total: number): number {
  for (const target of [0, (total - length) / 2, total - length])
    if (Math.abs(position - target) < NEAR) return Math.round(target)
  return grid(position)
}

/** Helps blocks line up: to a fine grid, the edges and the middle of the canvas. */
export const snap = {
  place: (block: StreamBlock, x: number, y: number) => ({
    x: along(x, block.w, STREAM_WIDTH),
    y: along(y, block.h, STREAM_HEIGHT),
  }),
  size: (block: StreamBlock, w: number, h: number) => ({
    w: Math.max(GRID, grid(block.x + w) - block.x),
    h: Math.max(GRID, grid(block.y + h) - block.y),
  }),
}
