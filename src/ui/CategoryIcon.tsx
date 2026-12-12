import { FALLBACK_CATEGORY_STYLE } from '../domain/defaultCategories'
import type { Category } from '../domain/types'

const SIZES = { small: 'h-9 w-9 text-lg', normal: 'h-10 w-10 text-xl', large: 'h-14 w-14 text-3xl' }

interface CategoryIconProps {
  category: Pick<Category, 'icon' | 'color'> | null | undefined
  size?: keyof typeof SIZES
}

/** Emoji der Kategorie auf hellem Hintergrund in ihrer Farbe */
export function CategoryIcon({ category, size = 'normal' }: CategoryIconProps) {
  const { icon, color } = category ?? FALLBACK_CATEGORY_STYLE
  return (
    <span className={`grid shrink-0 place-items-center rounded-xl ${SIZES[size]}`} style={{ background: `${color}22` }}>
      {icon}
    </span>
  )
}

export const getCategoryName = (category: Pick<Category, 'name'> | null | undefined) => category?.name ?? FALLBACK_CATEGORY_STYLE.name
export const getCategoryColor = (category: Pick<Category, 'color'> | null | undefined) => category?.color ?? FALLBACK_CATEGORY_STYLE.color
