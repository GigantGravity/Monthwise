import { describe, expect, it } from 'vitest'
import { createRandomUUID } from './lanTesting'

describe('createRandomUUID', () => {
  it('liefert gültige und jedes Mal andere UUIDs', () => {
    const ids = Array.from({ length: 200 }, createRandomUUID)
    for (const id of ids) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
