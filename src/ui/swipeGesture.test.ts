import { describe, expect, it } from 'vitest'
import {
  applyResistance,
  calculateReleaseVelocity,
  calculateSpringOffset,
  detectSwipeAxis,
  isSwipeCompleted,
  removeResistance,
} from './swipeGesture'

const LEFT_ONLY = { min: -Infinity, max: 0 }
const BOTH_WAYS = { min: -Infinity, max: Infinity }

describe('detectSwipeAxis', () => {
  it('wartet bei kleinen Bewegungen ab', () => expect(detectSwipeAxis(4, -6)).toBeNull())
  it('erkennt waagerechtes Wischen', () => expect(detectSwipeAxis(-30, 8)).toBe('x'))
  it('erkennt senkrechtes Wischen (Scrollen)', () => expect(detectSwipeAxis(5, 40)).toBe('y'))
})

describe('applyResistance', () => {
  it('folgt dem Finger im erlaubten Bereich genau', () => expect(applyResistance(-80, LEFT_ONLY)).toBe(-80))
  it('gibt außerhalb nur schwer nach', () => expect(applyResistance(100, LEFT_ONLY)).toBe(20))
  it('lässt sich umkehren', () => {
    for (const distance of [-80, 0, 55]) expect(removeResistance(applyResistance(distance, LEFT_ONLY), LEFT_ONLY)).toBeCloseTo(distance)
  })
})

describe('calculateReleaseVelocity', () => {
  it('rechnet mit den letzten Bewegungen', () => {
    const samples = [
      { coordinate: 0, time: 0 },
      { coordinate: 10, time: 400 },
      { coordinate: 60, time: 450 },
    ]
    expect(calculateReleaseVelocity(samples, 460)).toBe(1)
  })
  it('ist 0, wenn der Finger vor dem Loslassen ruht', () => {
    const samples = [
      { coordinate: 0, time: 0 },
      { coordinate: 80, time: 40 },
    ]
    expect(calculateReleaseVelocity(samples, 300)).toBe(0)
  })
  it('ist 0 ohne messbare Zeit', () => {
    const samples = [
      { coordinate: 0, time: 5 },
      { coordinate: 80, time: 5 },
    ]
    expect(calculateReleaseVelocity(samples, 5)).toBe(0)
  })
})

describe('isSwipeCompleted', () => {
  it('zählt langsames Wischen erst ab der Strecke', () => {
    expect(isSwipeCompleted(-89, -0.1, 90, LEFT_ONLY)).toBe(false)
    expect(isSwipeCompleted(-90, -0.1, 90, LEFT_ONLY)).toBe(true)
  })
  it('zählt schnelles Wischen auch auf kurzer Strecke', () => expect(isSwipeCompleted(-40, -0.8, 90, LEFT_ONLY)).toBe(true))
  it('ignoriert ein Zucken des Fingers', () => expect(isSwipeCompleted(-12, -2, 90, LEFT_ONLY)).toBe(false))
  it('bricht ab, wenn man zuletzt zurückwischt', () => expect(isSwipeCompleted(-150, 0.8, 90, LEFT_ONLY)).toBe(false))
  it('ignoriert die falsche Richtung', () => {
    expect(isSwipeCompleted(200, 2, 90, LEFT_ONLY)).toBe(false)
    expect(isSwipeCompleted(200, 2, 90, BOTH_WAYS)).toBe(true)
  })
})

describe('calculateSpringOffset', () => {
  it('beginnt an der Stelle und mit der Geschwindigkeit des Fingers', () => {
    expect(calculateSpringOffset(100, -2, 0)).toBe(100)
    expect(calculateSpringOffset(100, -2, 0.01)).toBeCloseTo(100 - 0.02, 3)
  })
  it('kommt ohne Nachschwingen am Ziel an', () => {
    const offsets = [0, 50, 100, 200, 400].map((time) => calculateSpringOffset(100, 0, time))
    expect(offsets).toEqual([...offsets].sort((a, b) => b - a))
    expect(offsets[4]).toBeGreaterThanOrEqual(0)
    expect(offsets[4]).toBeLessThan(0.5)
  })
})
