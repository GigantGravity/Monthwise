import { useState, type ChangeEvent } from 'react'
import { parseBackup, type Backup } from '../../data/backup'
import { financeStore } from '../../data/store'
import type { EntityName } from '../../domain/types'
import { useI18n } from '../../i18n/useI18n'
import { Sheet } from '../../ui/Sheet'

interface RestorePreview {
  backup: Backup
  /** Was noch fehlt und dazukäme */
  missing: Record<Exclude<EntityName, 'userSettings'>, number>
}

async function createPreview(backup: Backup): Promise<RestorePreview> {
  const changes = await financeStore.planRestore(backup)
  const count = (entity: EntityName) => changes.filter((change) => change.entity === entity).length
  return { backup, missing: { transactions: count('transactions'), categories: count('categories'), savingsGoals: count('savingsGoals') } }
}

/** Sicherung auswählen, sehen, was dazukommt, und ergänzen */
export function RestoreDialog({ onClose }: { onClose: () => void }) {
  const { t } = useI18n()
  const [preview, setPreview] = useState<RestorePreview | null>(null)
  const [hasError, setHasError] = useState(false)
  const [isRestored, setIsRestored] = useState(false)

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // sonst meldet der Browser dieselbe Datei kein zweites Mal
    if (!file) return
    const backup = parseBackup(await file.text())
    setHasError(!backup)
    setPreview(backup && (await createPreview(backup)))
  }

  function handleRestore() {
    if (preview) void financeStore.restoreBackup(preview.backup)
    setIsRestored(true)
  }

  return (
    <Sheet title={t.settings.restoreBackup} onClose={onClose}>
      <div className="space-y-4 pb-2">
        {!preview && (
          <>
            <p className="text-muted text-sm text-pretty">{t.settings.restoreExplanation}</p>
            <label className="btn-primary w-full cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-indigo-500">
              {t.settings.chooseBackup}
              <input
                type="file"
                accept=".json,application/json"
                className="sr-only"
                aria-label={t.settings.backupFile}
                onChange={(event) => void handleFile(event)}
              />
            </label>
            {hasError && (
              <p
                role="alert"
                className="rounded-2xl bg-rose-50 p-3 text-sm text-pretty text-rose-700 dark:bg-rose-500/10 dark:text-rose-400"
              >
                {t.settings.invalidBackup}
              </p>
            )}
          </>
        )}
        {preview && <RestoreSummary {...preview} isRestored={isRestored} onRestore={handleRestore} onClose={onClose} />}
      </div>
    </Sheet>
  )
}

interface RestoreSummaryProps extends RestorePreview {
  isRestored: boolean
  onRestore: () => void
  onClose: () => void
}

function RestoreSummary({ backup, missing, isRestored, onRestore, onClose }: RestoreSummaryProps) {
  const { t } = useI18n()
  const rows = [
    { label: t.settings.backupEntries, added: missing.transactions, total: backup.transactions.length },
    { label: t.settings.categories, added: missing.categories, total: backup.categories.length },
    { label: t.goals.title, added: missing.savingsGoals, total: backup.savingsGoals.length },
  ]
  const hasMissing = rows.some(({ added }) => added > 0)
  return (
    <>
      <p role="status" className="text-sm text-pretty">
        {isRestored ? t.settings.restored : hasMissing ? t.settings.restorePreview : t.settings.nothingToRestore}
      </p>
      <dl className="divide-y divide-slate-200 text-sm tabular-nums dark:divide-slate-800">
        {rows.map(({ label, added, total }) => (
          <div key={label} className="flex min-h-11 items-center justify-between gap-3">
            <dt className="font-medium">{label}</dt>
            <dd className="text-muted">{t.settings.newOfTotal(added, total)}</dd>
          </div>
        ))}
      </dl>
      {isRestored || !hasMissing ? (
        <button onClick={onClose} className="btn-primary w-full">
          {t.common.done}
        </button>
      ) : (
        <div className="flex gap-3">
          <button onClick={onClose} className="btn-ghost flex-1">
            {t.common.cancel}
          </button>
          <button onClick={onRestore} className="btn-primary flex-1">
            {t.common.add}
          </button>
        </div>
      )}
    </>
  )
}
