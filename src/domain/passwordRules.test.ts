import { describe, expect, it } from 'vitest'
import { isPasswordStrong, PASSWORD_RULES } from './passwordRules'

const unmetRules = (password: string) => PASSWORD_RULES.filter((rule) => !rule.isMet(password)).map((rule) => rule.label)

describe('isPasswordStrong', () => {
  it('akzeptiert ein Passwort mit Groß- und Kleinbuchstaben, Zahl und mindestens 8 Zeichen', () => {
    expect(isPasswordStrong('Sommer2026')).toBe(true)
  })

  it('lehnt zu kurze Passwörter ab, auch wenn alle Zeichenarten vorkommen', () => {
    expect(isPasswordStrong('Abc1234')).toBe(false)
    expect(unmetRules('Abc1234')).toEqual(['Mindestens 8 Zeichen'])
  })

  it('verlangt eine Zahl', () => {
    expect(unmetRules('Sommerzeit')).toEqual(['Eine Zahl (0–9)'])
  })

  it('verlangt Groß- und Kleinbuchstaben', () => {
    expect(unmetRules('sommer2026')).toEqual(['Ein Großbuchstabe (A–Z)'])
    expect(unmetRules('SOMMER2026')).toEqual(['Ein Kleinbuchstabe (a–z)'])
  })

  it('zählt Umlaute nicht als Buchstaben, weil Supabase nur A–Z prüft', () => {
    expect(unmetRules('ÄÖÜäöü123')).toEqual(['Ein Großbuchstabe (A–Z)', 'Ein Kleinbuchstabe (a–z)'])
  })

  it('erfüllt bei einem leeren Passwort keine Regel', () => {
    expect(unmetRules('')).toHaveLength(PASSWORD_RULES.length)
  })
})
