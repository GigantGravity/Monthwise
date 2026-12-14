import { describe, expect, it } from 'vitest'
import {
  CATEGORY_ICON_LABELS,
  CATEGORY_ICONS,
  DEFAULT_CATEGORY_ICON,
  LEGACY_EMOJI_ICONS,
  resolveCategoryIcon,
  UNKNOWN_CATEGORY_ICON,
} from './categoryIcons'

describe('Kategorie-Symbole', () => {
  it('enthalten jedes Symbol nur einmal', () => expect(new Set(CATEGORY_ICONS).size).toBe(CATEGORY_ICONS.length))

  it('enthalten das Standardsymbol', () => expect(CATEGORY_ICONS).toContain(DEFAULT_CATEGORY_ICON))

  it('passen in die Datenbankspalte (höchstens 16 Zeichen)', () =>
    CATEGORY_ICONS.forEach((icon) => expect(icon.length).toBeLessThanOrEqual(16)))

  it('bilden jedes alte Emoji auf ein auswählbares Symbol ab', () => {
    const targets = Object.values(LEGACY_EMOJI_ICONS).filter((icon) => icon !== UNKNOWN_CATEGORY_ICON)
    expect(CATEGORY_ICONS).toEqual(expect.arrayContaining(targets))
  })
})

describe('resolveCategoryIcon', () => {
  it('übersetzt ein altes Emoji in den Symbol-Schlüssel', () => expect(resolveCategoryIcon('🛒')).toBe('cart'))

  it('gibt „Abos & Verträge“ (früher 📱) das Abo-Symbol statt des Handys', () => expect(resolveCategoryIcon('📱')).toBe('subscription'))

  it('lässt Schlüssel und Unbekanntes unverändert', () => {
    expect(resolveCategoryIcon('cart')).toBe('cart')
    expect(resolveCategoryIcon('🦄')).toBe('🦄')
  })
})

describe('CATEGORY_ICON_LABELS', () => {
  it('benennt jedes auswählbare Symbol', () => CATEGORY_ICONS.forEach((icon) => expect(CATEGORY_ICON_LABELS[icon]).toBeTruthy()))
})
