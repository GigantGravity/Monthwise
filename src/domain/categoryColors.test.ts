import { describe, expect, it } from 'vitest'
import { buildCategory } from '../testing/factories'
import { CATEGORY_COLORS, findUsedColors, pickUnusedColor, resolveCategoryColor } from './categoryColors'
import { createDefaultCategories } from './defaultCategories'

const paletteValues = CATEGORY_COLORS.map(({ value }) => value)

describe('CATEGORY_COLORS', () => {
  it('enthalten jede Farbe nur einmal', () => expect(new Set(paletteValues).size).toBe(paletteValues.length))
})

describe('Standardkategorien', () => {
  it('haben je Art (Ausgabe, Einnahme) lauter verschiedene Farben aus der Palette', () => {
    for (const kind of ['expense', 'income'] as const) {
      const colors = createDefaultCategories()
        .filter((category) => category.kind === kind)
        .map((category) => category.color)
      expect(new Set(colors).size).toBe(colors.length)
      expect(paletteValues).toEqual(expect.arrayContaining(colors))
    }
  })
})

describe('resolveCategoryColor', () => {
  it('bildet eine alte, zu ähnliche Farbe auf die neue Palette ab', () => expect(resolveCategoryColor('#6366f1')).toBe('#1d4ed8'))

  it('lässt Farben der neuen Palette und Unbekanntes unverändert', () => {
    expect(resolveCategoryColor('#f97316')).toBe('#f97316')
    expect(resolveCategoryColor('#123456')).toBe('#123456')
  })

  it('bildet jede alte Farbe auf eine Farbe der Palette ab', () =>
    ['#6366f1', '#22c55e', '#a855f7', '#94a3b8'].forEach((color) => expect(paletteValues).toContain(resolveCategoryColor(color))))
})

describe('pickUnusedColor', () => {
  it('nimmt die erste Farbe, die bei Kategorien derselben Art noch frei ist', () => {
    const categories = [
      buildCategory({ color: '#dc2626', kind: 'expense' }),
      buildCategory({ color: '#ef4444', kind: 'expense' }), // alte Farbe, zählt als Rot
      buildCategory({ color: '#f97316', kind: 'income' }),
    ]
    expect(pickUnusedColor(categories, 'expense')).toBe('#f97316')
  })

  it('nimmt die am seltensten genutzte Farbe, wenn alle vergeben sind', () => {
    const categories = paletteValues.map((color) => buildCategory({ color, kind: 'expense' }))
    categories.push(buildCategory({ color: '#dc2626', kind: 'expense' }))
    expect(pickUnusedColor(categories, 'expense')).toBe('#f97316')
  })
})

describe('findUsedColors', () => {
  it('liefert die Farben derselben Art, ohne die gerade bearbeitete Kategorie', () => {
    const edited = buildCategory({ color: '#1d4ed8', kind: 'expense' })
    const categories = [edited, buildCategory({ color: '#6366f1', kind: 'expense' }), buildCategory({ color: '#16a34a', kind: 'income' })]
    expect([...findUsedColors(categories, 'expense', edited.id)]).toEqual(['#1d4ed8'])
  })
})
