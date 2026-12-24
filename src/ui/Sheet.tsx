import { useEffect, useRef, type FocusEvent, type ReactNode } from 'react'
import { useI18n } from '../i18n/useI18n'
import { useSwipe } from './useSwipe'
import { useVisibleViewportStyle } from './useVisibleViewport'

/** Ab dieser Strecke (in Pixeln) nach unten schließt sich das Fenster */
const CLOSE_SWIPE_DISTANCE = 100
/** Schließen geht nur nach unten */
const DOWN_ONLY = { min: 0, max: Infinity }

interface SheetProps {
  title: string
  onClose: () => void
  /** Rückfrage vor dem Schließen, z. B. bei ungespeicherten Änderungen. false = offen lassen */
  canClose?: () => boolean
  children: ReactNode
  /** Breiter auf großen Bildschirmen, z. B. für Tabellen */
  isWide?: boolean
  /** Bleibt unter dem scrollenden Inhalt immer sichtbar */
  footer?: ReactNode
}

/** Von unten einfahrendes Fenster (auf dem Desktop zentriert) */
export function Sheet({ title, onClose, canClose, children, isWide = false, footer }: SheetProps) {
  const { t } = useI18n()
  const viewportStyle = useVisibleViewportStyle()
  const backdropRef = useRef<HTMLDivElement>(null)
  const { swipeRef, swipeHandlers } = useSwipe<HTMLDivElement>({
    axis: 'y',
    bounds: DOWN_ONLY,
    completionDistance: CLOSE_SWIPE_DISTANCE,
    canComplete: canClose,
    onComplete: onClose,
    // Der Hintergrund wird genau so weit hell, wie das Fenster schon weg ist
    onMove: (position, element) => {
      if (backdropRef.current) backdropRef.current.style.opacity = String(1 - Math.max(0, position) / element.offsetHeight)
    },
  })
  const requestClose = () => {
    if (canClose?.() ?? true) onClose()
  }
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && (canClose?.() ?? true)) onClose()
    }
    window.addEventListener('keydown', closeOnEscape)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', closeOnEscape)
      document.body.style.overflow = ''
    }
  }, [onClose, canClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      style={viewportStyle}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div ref={backdropRef} className="animate-fade absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={requestClose} />
      <div
        ref={swipeRef}
        onFocus={keepFocusedFieldVisible}
        className={`animate-sheet safe-bottom relative flex max-h-[92%] w-full flex-col ${isWide ? 'max-w-3xl' : 'max-w-lg'} rounded-t-[2rem] bg-white px-5 pt-3 shadow-2xl after:absolute after:inset-x-0 after:top-full after:h-40 after:bg-inherit sm:rounded-[2rem] sm:pb-5 sm:after:hidden dark:bg-slate-900`}
      >
        {/* Das after-Element füllt die Lücke am unteren Rand, wenn man das Fenster nach oben zieht */}
        {/* Griff und Titelzeile: nach unten wischen schließt */}
        <div className="-mx-5 -mt-3 shrink-0 touch-none px-5 pt-3" data-testid="sheet-grabber" {...swipeHandlers}>
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">{title}</h2>
            <button
              onClick={requestClose}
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
