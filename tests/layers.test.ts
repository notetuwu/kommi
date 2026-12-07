import { describe, expect, it } from 'vitest'
import type { StreamBlock } from '../shared/types'
import { resizedBlocks, stretched } from '../src/pages/admin/stream/canvas/resize'
import { fitted } from '../src/pages/admin/stream/canvas/snap'
import { dropped, frontFirst } from '../src/pages/admin/stream/layers/layers'

/** "a b:g c:g" from front to back; b and c are in group g. */
const make = (text: string) =>
  text
    .split(' ')
    .map((part) => {
      const [id, group = ''] = part.split(':')
      return { id, group } as StreamBlock
    })
    .reverse()

const read = (blocks: StreamBlock[]) =>
  [...blocks]
    .reverse()
    .map((b) => (b.group ? `${b.id}:${b.group}` : b.id))
    .join(' ')

const drag = (list: string, what: string, target: string, where: 'above' | 'below' | 'inside') =>
  read(dropped(make(list), what, { target, where }))

describe('the list of blocks', () => {
  it('reorders', () => {
    expect(drag('a b c', 'c', 'a', 'above')).toBe('c a b')
    expect(drag('a b c', 'a', 'b', 'below')).toBe('b a c')
    expect(drag('a b', 'a', 'a', 'below')).toBe('a b')
  })

  it('moves into and out of groups', () => {
    expect(drag('a b:g c:g', 'a', 'group:g', 'inside')).toBe('a:g b:g c:g')
    expect(drag('a b:g c:g', 'a', 'c', 'above')).toBe('b:g a:g c:g')
    expect(drag('a b:g c:g', 'b', 'a', 'above')).toBe('b a c:g')
    expect(drag('a b:g c:g d', 'b', 'group:g', 'below')).toBe('a c:g b d')
  })

  it('moves whole groups, never into another', () => {
    expect(drag('a b:g c:g', 'group:g', 'a', 'above')).toBe('b:g c:g a')
    expect(drag('a:f b:f c:g d:g', 'group:g', 'b', 'above')).toBe('c:g d:g a:f b:f')
    expect(drag('a b:g c:g', 'group:g', 'b', 'below')).toBe('a b:g c:g')
  })

  it('keeps members of a group together', () => {
    expect(frontFirst(make('a:g b c:g')).map((b) => b.id)).toEqual(['a', 'c', 'b'])
  })
})

describe('the size of a group', () => {
  const at = (id: string, x: number, y: number, w: number, h: number) => ({ id, x, y, w, h }) as StreamBlock
  const blocks = [at('a', 100, 100, 400, 200), at('b', 150, 150, 100, 50)]

  it('moves everything along', () => {
    expect([...fitted(blocks, { x: 0, y: 50, w: 400, h: 200 }).values()]).toEqual([
      { x: 0, y: 50, w: 400, h: 200 },
      { x: 50, y: 100, w: 100, h: 50 },
    ])
  })

  it('stretches everything in proportion', () => {
    expect(fitted(blocks, { x: 100, y: 100, w: 800, h: 200 }).get('b')).toEqual({ x: 200, y: 150, w: 200, h: 50 })
  })
})

describe('dragging sides and corners', () => {
  const canvas = { width: 1920, height: 1080 }
  const options = { canvas, free: true, even: false }
  const at = (id: string, x: number, y: number, w: number, h: number) =>
    ({ id, x, y, w, h, size: 40, padding: 10, radius: 20, border: 0 }) as StreamBlock
  const box = { x: 100, y: 100, w: 400, h: 200 }

  it('keeps the opposite side in place', () => {
    expect(stretched(box, 'w', 50, 99, options)).toEqual({ x: 150, y: 100, w: 350, h: 200 })
    expect(stretched(box, 'n', 99, -40, options)).toEqual({ x: 100, y: 60, w: 400, h: 240 })
    expect(stretched(box, 'se', 10, 20, options)).toEqual({ x: 100, y: 100, w: 410, h: 220 })
    // It cannot be turned inside out.
    expect(stretched(box, 'w', 5000, 0, options)).toEqual({ x: 480, y: 100, w: 20, h: 200 })
  })

  it('lines up with the canvas', () => {
    expect(stretched(box, 'w', -91, 0, { ...options, free: false }).x).toBe(0)
    expect(stretched(box, 'e', 453, 0, { ...options, free: false }).w).toBe(860)
  })

  it('scales a group with its text by the corner, and only stretches it by the side', () => {
    const blocks = [at('a', 100, 100, 400, 200), at('b', 200, 150, 100, 50)]
    const corner = resizedBlocks(blocks, 'se', 400, 30, options)

    expect(corner.get('b')).toEqual({ x: 300, y: 200, w: 200, h: 100, size: 80, padding: 20, radius: 40, border: 0 })
    expect(resizedBlocks(blocks, 'e', 400, 30, options).get('b')).toEqual({ x: 300, y: 150, w: 200, h: 50 })
    // From the other corner, the lower right one stays.
    expect(resizedBlocks(blocks, 'nw', 200, 0, options).get('a')).toMatchObject({ x: 300, y: 200, w: 200, h: 100 })
  })
})
