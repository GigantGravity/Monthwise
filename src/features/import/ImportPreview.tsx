import { useMemo, type ReactNode } from 'react'
import { groupByMerchant, SKIP_REASONS, type MerchantGroup } from '../../domain/importGroups'
import { useI18n } from '../../i18n/useI18n'
import type { LoadedStatement, ReadingOptions } from './BankImportDialog'
import type { ImportRow } from './importRow'
import { MerchantGroupRow } from './MerchantGroupRow'
import { ReadingOptionFields } from './ReadingOptionFields'

export type UpdateRows = (indexes: number[], patch: Partial<ImportRow>) => void

interface ImportPreviewProps {
  statement: LoadedStatement
  onReadingChange: (options: ReadingOptions) => void
  onUpdateRows: UpdateRows
  onChooseOtherFile: () => void
}

/** Umsätze vor dem Import prüfen: erst unbekannte Händler, dann erkannte, zuletzt vorab abgewählte */
export function ImportPreview({ statement, onReadingChange, onUpdateRows, onChooseOtherFile }: ImportPreviewProps) {
  const { t } = useI18n()
  const { rows, unsupportedCurrencyCount } = statement
  const { uncertain, certain, skipped } = useMemo(() => groupByMerchant(rows), [rows])
  const skippedReasons = SKIP_REASONS.filter((reason) => skipped[reason].length > 0)

  return (
    <div className="space-y-6 pb-4">
      <div>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium" data-testid="import-summary">
            {t.import.summary(rows.length)}
          </p>
          <button
            onClick={onChooseOtherFile}
            className="-mr-2 min-h-11 shrink-0 rounded-xl px-2 text-sm font-medium text-indigo-600 dark:text-indigo-400"
          >
            {t.import.otherFile}
          </button>
        </div>
        {unsupportedCurrencyCount > 0 && (
          <p className="text-muted text-sm text-pretty" data-testid="currency-hint">
            {t.import.unsupportedCurrencyHint(unsupportedCurrencyCount)}
          </p>
        )}
        <ReadingOptionFields statement={statement} onChange={onReadingChange} />
      </div>

      {uncertain.length > 0 && (
        <Section title={t.import.uncertain} hint={t.import.uncertainHint}>
          <GroupList groups={uncertain} onUpdateRows={onUpdateRows} />
        </Section>
      )}
      {certain.length > 0 && (
        <Section title={t.import.certain}>
          <GroupList groups={certain} onUpdateRows={onUpdateRows} />
        </Section>
      )}
      {skippedReasons.length > 0 && (
        <Section title={t.import.skipped} hint={t.import.skippedHint}>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {skippedReasons.map((reason) => (
              <details key={reason} className="group/skipped" data-testid={`skipped-${reason}`}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3 [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 text-sm">
                    <span className="block font-medium">
                      {t.import.skippedCount[reason](skipped[reason].reduce((count, group) => count + group.items.length, 0))}
                    </span>
                    <span className="text-muted block text-pretty">{t.import.skippedReason[reason]}</span>
                  </span>
                  <Chevron />
                </summary>
                <GroupList groups={skipped[reason]} onUpdateRows={onUpdateRows} />
              </details>
            ))}
          </div>
        </Section>
      )}
    </div>
  )
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h3 className="font-semibold">{title}</h3>
      {hint && <p className="text-muted text-sm text-pretty">{hint}</p>}
      <div className="mt-1">{children}</div>
    </section>
  )
}

function GroupList({ groups, onUpdateRows }: { groups: MerchantGroup<ImportRow>[]; onUpdateRows: UpdateRows }) {
  return (
    <ul className="divide-y divide-slate-200 dark:divide-slate-800">
      {groups.map((group) => (
        <MerchantGroupRow key={group.key} group={group} onUpdateRows={onUpdateRows} />
      ))}
    </ul>
  )
}

function Chevron() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="text-muted h-5 w-5 shrink-0 transition group-open/skipped:rotate-180"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}
