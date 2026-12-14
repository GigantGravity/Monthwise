import { useId } from 'react'
import { resolveCategoryColor } from '../domain/categoryColors'
import { resolveCategoryIcon } from '../domain/categoryIcons'
import { FALLBACK_CATEGORY_STYLE } from '../domain/defaultCategories'
import type { Category } from '../domain/types'
import { CATEGORY_ICON_ARTWORK } from './categoryIconArtwork'

const SIZES = { tiny: 'h-7 w-7 text-lg', small: 'h-9 w-9 text-2xl', normal: 'h-10 w-10 text-2xl', large: 'h-14 w-14 text-4xl' }

interface CategoryIconProps {
  category: Pick<Category, 'icon'> | null | undefined
  size?: keyof typeof SIZES
}

/** Eigene Zeichnung der Kategorie. Ein unbekanntes Symbol (z. B. ein Emoji) wird als Text gezeigt. */
export function CategoryIcon({ category, size = 'normal' }: CategoryIconProps) {
  const icon = resolveCategoryIcon((category ?? FALLBACK_CATEGORY_STYLE).icon)
  const artwork = CATEGORY_ICON_ARTWORK[icon]
  if (!artwork) {
    return (
      <span className={`grid shrink-0 place-items-center ${SIZES[size]}`} aria-hidden="true">
        {icon}
      </span>
    )
  }
  return <CategoryArtwork artwork={artwork} className={SIZES[size]} />
}

interface CategoryArtworkProps {
  artwork: string
  className: string
}

/** Weißer Rand um das Motiv und weicher Schatten darunter, damit es ohne Kachel auf hellem und dunklem Grund steht */
function CategoryArtwork({ artwork, className }: CategoryArtworkProps) {
  // Filter-IDs müssen im Dokument eindeutig sein; useId liefert Zeichen, die in url(#…) stören
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  return (
    <svg
      viewBox="0 0 48 48"
      className={`shrink-0 overflow-visible ${className}`}
      aria-hidden="true"
      stroke="#1e293b"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <filter id={`${id}-outline`} x="-25%" y="-25%" width="150%" height="150%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="2.4" result="spread" />
          <feFlood floodColor="#fff" />
          <feComposite in2="spread" operator="in" result="outline" />
          <feMerge>
            <feMergeNode in="outline" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={`${id}-shadow`} x="-50%" y="-200%" width="200%" height="500%">
          <feGaussianBlur stdDeviation="1.4" />
        </filter>
      </defs>
      <ellipse
        cx="24"
        cy="46.5"
        rx="17"
        ry="2.8"
        stroke="none"
        className="fill-black opacity-15 dark:opacity-60"
        filter={`url(#${id}-shadow)`}
      />
      {/* Die Zeichnungen sind feste Konstanten aus dem Code, keine Nutzereingaben */}
      <g filter={`url(#${id}-outline)`} dangerouslySetInnerHTML={{ __html: artwork.replaceAll('{ID}', id) }} />
    </svg>
  )
}

export const getCategoryName = (category: Pick<Category, 'name'> | null | undefined) => category?.name ?? FALLBACK_CATEGORY_STYLE.name
export const getCategoryColor = (category: Pick<Category, 'color'> | null | undefined) =>
  resolveCategoryColor(category?.color ?? FALLBACK_CATEGORY_STYLE.color)
