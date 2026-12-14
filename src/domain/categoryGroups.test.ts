import { describe, expect, it } from 'vitest'
import { buildCategory } from '../testing/factories'
import { groupCategoriesByArea } from './categoryGroups'

const summarize = (categories: Parameters<typeof groupCategoriesByArea>[0]) =>
  groupCategoriesByArea(categories).map((group) => [group.label, group.categories.map((category) => category.name)])

describe('groupCategoriesByArea', () => {
  it('ordnet Kategorien über ihr Symbol den Bereichen der Symbolauswahl zu, in deren Reihenfolge', () => {
    const categories = [
      buildCategory({ name: 'Auto', icon: '🚗', sortOrder: 0 }),
      buildCategory({ name: 'Wohnen', icon: '🏠', sortOrder: 1 }),
      buildCategory({ name: 'Strom', icon: '💡', sortOrder: 2 }),
    ]
    expect(summarize(categories)).toEqual([
      ['Wohnen & Haushalt', ['Wohnen', 'Strom']],
      ['Mobilität', ['Auto']],
    ])
  })

  it('behält innerhalb eines Bereichs die eigene Sortierung bei', () => {
    const categories = [
      buildCategory({ name: 'Café', icon: '☕', sortOrder: 5 }),
      buildCategory({ name: 'Lebensmittel', icon: '🛒', sortOrder: 1 }),
    ]
    expect(summarize(categories)).toEqual([['Essen & Trinken', ['Lebensmittel', 'Café']]])
  })

  it('legt Kategorien mit unbekanntem Symbol unter „Sonstiges“ ab', () => {
    const categories = [
      buildCategory({ name: 'Kiste', icon: '📦', sortOrder: 0 }),
      buildCategory({ name: 'Eigenes', icon: '🦄', sortOrder: 1 }),
    ]
    expect(summarize(categories)).toEqual([['Sonstiges', ['Kiste', 'Eigenes']]])
  })

  it('lässt leere Bereiche weg', () => expect(groupCategoriesByArea([])).toEqual([]))
})
