import { describe, expect, it } from 'vitest'
import { kanFjernes } from './status'

describe('kanFjernes', () => {
  it('forslag og under test kan fjernes', () => {
    expect(kanFjernes('forslag')).toBe(true)
    expect(kanFjernes('under_test')).toBe(true)
  })
  it('verificeret og afvist kan ikke fjernes', () => {
    expect(kanFjernes('verificeret')).toBe(false)
    expect(kanFjernes('afvist')).toBe(false)
  })
})
