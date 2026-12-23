import { describe, expect, it } from 'vitest'
import { buildCategory } from '../testing/factories'
import { groupCategoriesByArea } from './categoryGroups'

const summarize = (categories: Parameters<typeof groupCategoriesByArea>[0]) =>
  groupCategoriesByArea(categories).map((group) => [group.area, group.categories.map((category) => category.name)])

describe('groupCategoriesByArea', () => {
  it('ordnet Kategorien über ihr Symbol den Bereichen der Symbolauswahl zu, in deren Reihenfolge', () => {
    const categories = [
      buildCategory({ name: 'Auto', icon: 'car', sortOrder: 0 }),
      buildCategory({ name: 'Wohnen', icon: 'home', sortOrder: 1 }),
      buildCategory({ name: 'Strom', icon: 'bulb', sortOrder: 2 }),
    ]
    expect(summarize(categories)).toEqual([
      ['home', ['Wohnen', 'Strom']],
      ['mobility', ['Auto']],
    ])
  })

  it('behält innerhalb eines Bereichs die eigene Sortierung bei', () => {
    const categories = [
      buildCategory({ name: 'Café', icon: 'coffee', sortOrder: 5 }),
      buildCategory({ name: 'Lebensmittel', icon: 'cart', sortOrder: 1 }),
    ]
    expect(summarize(categories)).toEqual([['food', ['Lebensmittel', 'Café']]])
  })

  it('legt Kategorien mit unbekanntem Symbol unter „Sonstiges“ ab', () => {
    const categories = [
      buildCategory({ name: 'Kiste', icon: 'box', sortOrder: 0 }),
      buildCategory({ name: 'Eigenes', icon: '🦄', sortOrder: 1 }),
    ]
    expect(summarize(categories)).toEqual([['other', ['Kiste', 'Eigenes']]])
  })

  it('ordnet Kategorien mit altem Emoji wie das passende neue Symbol zu', () => {
    const categories = [
      buildCategory({ name: 'Auto', icon: '🚗', sortOrder: 0 }),
      buildCategory({ name: 'Bahn', icon: 'train', sortOrder: 1 }),
    ]
    expect(summarize(categories)).toEqual([['mobility', ['Auto', 'Bahn']]])
  })

  it('lässt leere Bereiche weg', () => expect(groupCategoriesByArea([])).toEqual([]))
})
