import { describe, expect, it } from 'vitest'
import { isEmailValid } from './emailAddress'

describe('isEmailValid', () => {
  it.each(['max@example.com', 'max.mustermann+monthwise@mail.example.de', ' max@example.com '])('akzeptiert %s', (email) => {
    expect(isEmailValid(email)).toBe(true)
  })

  it.each([
    ['ohne @', 'max.example.com'],
    ['ohne Domain-Endung', 'max@example'],
    ['mit zu kurzer Endung', 'max@example.d'],
    ['mit zwei @', 'max@@example.com'],
    ['mit Leerzeichen', 'max mustermann@example.com'],
    ['ohne Namen vor dem @', '@example.com'],
    ['mit doppeltem Punkt in der Domain', 'max@example..com'],
    ['leer', ''],
  ])('lehnt Adressen %s ab', (_description, email) => {
    expect(isEmailValid(email)).toBe(false)
  })
})
