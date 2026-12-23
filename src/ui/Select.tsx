import type { ComponentProps } from 'react'

interface SelectProps extends ComponentProps<'select'> {
  /** Breite und Platzierung, `className` gilt für das Feld selbst */
  wrapperClassName?: string
}

/** Auswahlfeld mit Pfeil, damit man es als Auswahl erkennt */
export function Select({ wrapperClassName = '', className = '', children, ...selectProps }: SelectProps) {
  return (
    <span className={`relative block ${wrapperClassName}`}>
      <select {...selectProps} className={`field pr-9! ${className}`}>
        {children}
      </select>
      <svg
        viewBox="0 0 24 24"
        className="text-muted pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </span>
  )
}
