import { useEffect, type FocusEvent, type ReactNode } from 'react'
import { useI18n } from '../i18n/useI18n'
import { useSwipe } from './useSwipe'
import { useVisibleViewportStyle } from './useVisibleViewport'

/** Ab dieser Strecke (in Pixeln) nach unten schließt sich das Fenster */
const CLOSE_SWIPE_DISTANCE = 100

interface SheetProps {
  title: string
  onClose: () => void
  children: ReactNode
  /** Breiter auf großen Bildschirmen, z. B. für Tabellen */
  isWide?: boolean
  /** Bleibt unter dem scrollenden Inhalt immer sichtbar */
  footer?: ReactNode
}

/** Von unten einfahrendes Fenster (auf dem Desktop zentriert) */
export function Sheet({ title, onClose, children, isWide = false, footer }: SheetProps) {
  const { t } = useI18n()
  const viewportStyle = useVisibleViewportStyle()
  const { distance, isSwiping, swipeHandlers } = useSwipe({
    axis: 'y',
    onSwipeEnd: (swipedDistance) => swipedDistance >= CLOSE_SWIPE_DISTANCE && onClose(),
  })
  const offset = Math.max(0, distance)
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', closeOnEscape)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', closeOnEscape)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      style={viewportStyle}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="animate-fade absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div
        onFocus={keepFocusedFieldVisible}
        style={{ transform: offset ? `translateY(${offset}px)` : undefined, transition: isSwiping ? 'none' : 'transform 200ms ease-out' }}
        className={`animate-sheet safe-bottom relative flex max-h-[92%] w-full flex-col ${isWide ? 'max-w-3xl' : 'max-w-lg'} rounded-t-[2rem] bg-white px-5 pt-3 shadow-2xl sm:rounded-[2rem] sm:pb-5 dark:bg-slate-900`}
      >
        {/* Griff und Titelzeile: nach unten wischen schließt */}
        <div className="-mx-5 -mt-3 shrink-0 touch-none px-5 pt-3" data-testid="sheet-grabber" {...swipeHandlers}>
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">{title}</h2>
            <button
              onClick={onClose}
              className="text-muted grid h-11 w-11 place-items-center rounded-full bg-slate-100 dark:bg-slate-800"
              aria-label={t.common.close}
            >
              ✕
            </button>
          </div>
        </div>
        {/* Eigener Scrollbereich, damit Titel und Fußzeile stehen bleiben. pt-1: Platz für den Fokusrahmen */}
        <div className="relative -mx-5 min-h-0 overflow-y-auto overscroll-contain px-5 pt-1">{children}</div>
        {footer && <div className="-mx-5 shrink-0 border-t border-slate-200 px-5 pt-3 dark:border-slate-800">{footer}</div>}
      </div>
    </div>
  )
}

/** Nach dem Öffnen der Tastatur das angetippte Feld in den sichtbaren Bereich holen */
function keepFocusedFieldVisible(event: FocusEvent<HTMLElement>) {
  const field = event.target
  if (!field.matches('input, select, textarea')) return
  setTimeout(() => field.scrollIntoView({ block: 'nearest' }), 300)
}
