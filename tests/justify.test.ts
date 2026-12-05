import { describe, expect, it } from 'vitest'
import { justifyRows } from '../src/pages/home/justify'

describe('justified rows', () => {
  it('close a row once it would be no taller than the target', () => {
    // At 1000 wide with gaps of 10: two wide pieces make a row 330 tall, three make one 218 tall.
    expect(justifyRows([1.5, 1.5, 1.5, 1.5, 1.5], 1000, 280, 10).rows).toEqual([
      [0, 1, 2],
      [3, 4],
    ])
  })

  it('stretch a last row that is nearly full, and leave a very short one at its own height', () => {
    expect(justifyRows([0.8, 1.78, 1.33], 1070, 280, 14)).toEqual({ rows: [[0, 1, 2]], lastStretched: true })
    expect(justifyRows([2, 2, 1], 1000, 280, 10).lastStretched).toBe(false)
  })
})
