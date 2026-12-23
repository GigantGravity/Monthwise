import { describe, expect, it } from 'vitest'
import { CATEGORY_ICONS } from '../domain/categoryIcons'
import { MIN_PASSWORD_LENGTH } from '../domain/passwordRules'
import { de } from './de'
import { en } from './en'

/** Alle festen Texte mit ihrem Pfad, z. B. "auth.signIn" */
function listTexts(node: unknown, path = ''): Array<[string, string]> {
  if (typeof node === 'string') return [[path, node]]
  if (typeof node !== 'object' || node === null) return []
  return Object.entries(node).flatMap(([key, value]) => listTexts(value, path ? `${path}.${key}` : key))
}

describe.each([
  ['de', de],
  ['en', en],
] as const)('Texte (%s)', (_language, texts) => {
  it('sind nie leer', () => listTexts(texts).forEach(([path, text]) => expect(text.trim(), path).not.toBe('')))

  it('schließen jede Fettung wieder', () => listTexts(texts).forEach(([path, text]) => expect(text.split('**').length % 2, path).toBe(1)))

  it('benennen jedes Kategorie-Symbol', () => CATEGORY_ICONS.forEach((icon) => expect(texts.icons[icon], icon).toBeTruthy()))

  it('nennen die geltende Mindestlänge für Passwörter', () => expect(texts.auth.rules.length).toContain(String(MIN_PASSWORD_LENGTH)))
})

describe('Englische Texte', () => {
  it('enthalten keine deutschen Reste', () =>
    listTexts(en).forEach(([path, text]) => expect(text, path).not.toMatch(/[äöüß„]|\b(und|oder|nicht|Bitte|z\. B\.)\b/i)))

  it('haben genauso viele CSV-Spalten wie die deutschen', () => expect(en.csvColumns).toHaveLength(de.csvColumns.length))
})
