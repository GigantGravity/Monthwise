import { describe, expect, it } from 'vitest'
import { CATEGORY_ICONS, UNKNOWN_CATEGORY_ICON } from '../domain/categoryIcons'
import { CATEGORY_ICON_ARTWORK } from './categoryIconArtwork'

describe('CATEGORY_ICON_ARTWORK', () => {
  it('hat eine Zeichnung für jedes auswählbare Symbol und für „Ohne Kategorie“', () =>
    [...CATEGORY_ICONS, UNKNOWN_CATEGORY_ICON].forEach((icon) => expect(CATEGORY_ICON_ARTWORK[icon]).toBeTruthy()))
})
