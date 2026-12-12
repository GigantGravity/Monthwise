import { describe, expect, it } from 'vitest'
import { detectSwipeAxis } from './swipeGesture'

describe('detectSwipeAxis', () => {
  it('wartet bei kleinen Bewegungen ab', () => expect(detectSwipeAxis(4, -6)).toBeNull())
  it('erkennt waagerechtes Wischen', () => expect(detectSwipeAxis(-30, 8)).toBe('x'))
  it('erkennt senkrechtes Wischen (Scrollen)', () => expect(detectSwipeAxis(5, 40)).toBe('y'))
})
