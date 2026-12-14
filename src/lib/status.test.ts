import { describe, expect, it } from 'vitest'
import { DIREKTE_METODE, gemTekster, kanFjernes, oprettelsesStatus } from './status'

describe('kanFjernes', () => {
  it('forslag og under test kan fjernes af alle skrivere', () => {
    expect(kanFjernes('forslag', false)).toBe(true)
    expect(kanFjernes('under_test', false)).toBe(true)
  })
  it('verificeret kan kun fjernes af redaktør+', () => {
    expect(kanFjernes('verificeret', true)).toBe(true)
    expect(kanFjernes('verificeret', false)).toBe(false)
  })
  it('afvist kan aldrig fjernes', () => {
    expect(kanFjernes('afvist', true)).toBe(false)
    expect(kanFjernes('afvist', false)).toBe(false)
  })
})

describe('oprettelsesStatus', () => {
  it('redaktør+ opretter direkte som verificeret', () => {
    expect(oprettelsesStatus(true)).toEqual({ status: 'verificeret', verification_method: DIREKTE_METODE })
  })
  it('ren bruger opretter fortsat et forslag', () => {
    expect(oprettelsesStatus(false)).toEqual({ status: 'forslag', verification_method: null })
  })
})

describe('gemTekster', () => {
  it('siger verificeret for redaktør+', () => {
    expect(gemTekster(true, 'farvematch')).toEqual({ knap: 'Gem farvematch', note: 'Gemmes som verificeret' })
  })
  it('siger forslag for ren bruger', () => {
    expect(gemTekster(false, 'printopskrift').knap).toBe('Gem som forslag')
  })
})
