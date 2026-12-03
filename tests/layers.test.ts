import { describe, expect, it } from 'vitest'
import type { StreamBlock } from '../shared/types'
import { dropped, frontFirst } from '../src/pages/admin/stream/layers'
import { fitted } from '../src/pages/admin/stream/snap'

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
