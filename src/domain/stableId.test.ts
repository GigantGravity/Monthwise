import { describe, expect, it } from 'vitest'
import { createStableId } from './stableId'

describe('createStableId', () => {
  it('liefert für denselben Text dieselbe gültige UUID', async () => {
    const id = await createStableId('user-1:Wohnen')
    expect(id).toBe(await createStableId('user-1:Wohnen'))
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })

  it('liefert für verschiedene Texte verschiedene IDs', async () => {
    expect(await createStableId('user-1:Wohnen')).not.toBe(await createStableId('user-2:Wohnen'))
  })
})
