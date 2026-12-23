import { useI18n } from '../../i18n/useI18n'

interface EmptyMonthProps {
  onImport: () => void
  onAddEntry: () => void
}

/** Leerer Monat: beide Wege zu den ersten Zahlen, der Import ist der schnellere */
export function EmptyMonth({ onImport, onAddEntry }: EmptyMonthProps) {
  const { t } = useI18n()
  return (
    <div className="card text-center">
      <p className="font-semibold">{t.month.empty}</p>
      <p className="text-muted mt-1 text-sm text-balance">{t.month.emptyHint}</p>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <button onClick={onImport} className="btn-primary">
          {t.month.importStatement}
        </button>
        <button onClick={onAddEntry} className="btn-ghost">
          {t.month.enterManually}
        </button>
      </div>
    </div>
  )
}
