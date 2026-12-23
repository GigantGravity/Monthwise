import { describe, expect, it } from 'vitest'
import { isPasswordStrong, PASSWORD_RULES } from './passwordRules'

const unmetRules = (password: string) => PASSWORD_RULES.filter((rule) => !rule.isMet(password)).map((rule) => rule.id)

describe('isPasswordStrong', () => {
  it('akzeptiert ein Passwort mit Groß- und Kleinbuchstaben, Zahl und mindestens 8 Zeichen', () => {
    expect(isPasswordStrong('Sommer2026')).toBe(true)
  })

  it('lehnt zu kurze Passwörter ab, auch wenn alle Zeichenarten vorkommen', () => {
    expect(isPasswordStrong('Abc1234')).toBe(false)
    expect(unmetRules('Abc1234')).toEqual(['length'])
  })

  it('verlangt eine Zahl', () => {
    expect(unmetRules('Sommerzeit')).toEqual(['digit'])
  })

  it('verlangt Groß- und Kleinbuchstaben', () => {
    expect(unmetRules('sommer2026')).toEqual(['uppercase'])
    expect(unmetRules('SOMMER2026')).toEqual(['lowercase'])
  })

  it('zählt Umlaute nicht als Buchstaben, weil Supabase nur A–Z prüft', () => {
    expect(unmetRules('ÄÖÜäöü123')).toEqual(['uppercase', 'lowercase'])
  })

  it('erfüllt bei einem leeren Passwort keine Regel', () => {
    expect(unmetRules('')).toHaveLength(PASSWORD_RULES.length)
  })
})
