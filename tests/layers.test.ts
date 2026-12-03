import { describe, expect, it } from 'vitest'
import type { StreamBlock } from '../shared/types'
import { dropped, frontFirst } from '../src/pages/admin/stream/layers'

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
