import type { ReactNode } from 'react'
import { CategoryIcon } from '../../ui/CategoryIcon'

interface SettingsRowProps {
  icon: string
  title: string
  hint: string
  onClick: () => void
  isDisabled?: boolean
  className?: string
}

/** Zeile in einer Karte, die etwas öffnet oder herunterlädt */
export function SettingsRow({ icon, title, hint, onClick, isDisabled = false, className = '' }: SettingsRowProps) {
  return (
    <button
      onClick={onClick}
      disabled={isDisabled}
      className={`flex min-h-16 w-full items-center gap-3 px-5 py-3 text-left enabled:hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:enabled:hover:bg-slate-800/50 ${className}`}
    >
      <CategoryIcon category={{ icon }} size="small" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="text-muted block text-sm text-pretty">{hint}</span>
      </span>
      <span aria-hidden className="text-muted text-xl">
        ›
      </span>
    </button>
  )
}

/** Karte aus mehreren `SettingsRow` */
export function SettingsRows({ children }: { children: ReactNode }) {
  return <div className="card divide-y divide-slate-200 overflow-hidden p-0! dark:divide-slate-800">{children}</div>
}
