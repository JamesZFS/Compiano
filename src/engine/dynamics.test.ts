import { describe, expect, it } from 'vitest'
import { dynamicsFactor } from './dynamics'

describe('dynamics from trigger velocity', () => {
  it('leaves a normal strike unchanged', () => {
    expect(dynamicsFactor(80, 1)).toBeCloseTo(1)
    expect(dynamicsFactor(80, 0.5)).toBeCloseTo(1)
  })

  it('follows the trigger up and down', () => {
    expect(dynamicsFactor(40, 1)).toBeLessThan(1)
    expect(dynamicsFactor(120, 1)).toBeGreaterThan(1)
  })

  it('does nothing at zero depth', () => {
    for (const v of [1, 40, 80, 127]) expect(dynamicsFactor(v, 0)).toBe(1)
  })

  it('follows less at lower depth', () => {
    expect(dynamicsFactor(127, 0.4)).toBeLessThan(dynamicsFactor(127, 1))
    expect(dynamicsFactor(20, 0.4)).toBeGreaterThan(dynamicsFactor(20, 1))
  })

  it('stays inside bounds however extreme the input', () => {
    for (const v of [0, 1, 127, 999, -5]) {
      const f = dynamicsFactor(v, 1)
      expect(f).toBeGreaterThanOrEqual(0.4)
      expect(f).toBeLessThanOrEqual(1.5)
    }
  })
})
