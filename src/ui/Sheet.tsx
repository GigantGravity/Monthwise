import { useEffect, type FocusEvent, type ReactNode } from 'react'
import { useVisibleViewportStyle } from './useVisibleViewport'

interface SheetProps {
  title: string
  onClose: () => void
  children: ReactNode
  /** Breiter auf großen Bildschirmen, z. B. für Tabellen */
  isWide?: boolean
}

/** Von unten einfahrendes Fenster (auf dem Desktop zentriert) */
export function Sheet({ title, onClose, children, isWide = false }: SheetProps) {
  const viewportStyle = useVisibleViewportStyle()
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
        className={`animate-sheet safe-bottom relative max-h-[92%] w-full overflow-y-auto ${isWide ? 'max-w-3xl' : 'max-w-lg'} rounded-t-[2rem] bg-white px-5 pt-3 shadow-2xl sm:rounded-[2rem] sm:pb-5 dark:bg-slate-900`}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800"
            aria-label="Schließen"
          >
            ✕
          </button>
        </div>
        {children}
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
