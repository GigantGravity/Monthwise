import type { EntryKind } from '../domain/types'
import { useI18n } from '../i18n/useI18n'
import { SegmentedControl } from './SegmentedControl'

/** Auswahl zwischen Ausgabe und Einnahme */
export function EntryKindControl({ value, onChange }: { value: EntryKind; onChange: (kind: EntryKind) => void }) {
  const { t } = useI18n()
  return (
    <SegmentedControl
      options={[
        { value: 'expense', label: t.common.expense, activeClassName: 'text-rose-600 dark:text-rose-400' },
        { value: 'income', label: t.common.income, activeClassName: 'text-emerald-600 dark:text-emerald-400' },
      ]}
      value={value}
      onChange={onChange}
    />
  )
}
