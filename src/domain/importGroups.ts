import type { ImportCandidate } from './bankStatementImport'
import { createMerchantKey } from './merchantName'

/** Warum ein Umsatz vorab abgewählt ist */
export type SkipReason = 'duplicate' | 'payPal' | 'cash' | 'cardBill' | 'cardCredit'
export const SKIP_REASONS: SkipReason[] = ['cardBill', 'payPal', 'cash', 'cardCredit', 'duplicate']

export function getSkipReason(candidate: ImportCandidate): SkipReason | null {
  if (candidate.isDuplicate) return 'duplicate'
  if (candidate.isPayPalPayment) return 'payPal'
  if (candidate.isCashWithdrawal) return 'cash'
  if (candidate.isCardBillPayment) return candidate.kind === 'expense' ? 'cardBill' : 'cardCredit'
  return null
}

/** Umsätze eines Händlers, die sich gemeinsam zuordnen lassen */
export interface MerchantGroup<T extends ImportCandidate> {
  key: string
  items: Array<{ row: T; index: number }>
}

export interface ImportGroups<T extends ImportCandidate> {
  /** Kategorie nur geraten: gehört nach oben, damit man sie prüft */
  uncertain: MerchantGroup<T>[]
  certain: MerchantGroup<T>[]
  skipped: Record<SkipReason, MerchantGroup<T>[]>
}

/**
 * Fasst Umsätze nach Händler zusammen, die häufigsten zuerst. Verschiedene Vorschläge (z. B. Amazon und Amazon Prime)
 * und Währungen bleiben getrennt. Die Einteilung hängt nur an der Datei, damit beim Bearbeiten keine Zeile springt.
 */
export function groupByMerchant<T extends ImportCandidate>(rows: T[]): ImportGroups<T> {
  const groups = new Map<string, MerchantGroup<T>>()
  rows.forEach((row, index) => {
    const key = [
      getSkipReason(row),
      row.kind,
      row.currency,
      row.suggestedCategoryId,
      row.isSuggestionCertain,
      createMerchantKey(row.note),
    ].join('|')
    const group = groups.get(key) ?? { key, items: [] }
    group.items.push({ row, index })
    groups.set(key, group)
  })
  const sorted = [...groups.values()].sort((a, b) => b.items.length - a.items.length)
  const findGroups = (matches: (candidate: T) => boolean) => sorted.filter(({ items }) => matches(items[0].row))
  return {
    uncertain: findGroups((row) => !getSkipReason(row) && !row.isSuggestionCertain),
    certain: findGroups((row) => !getSkipReason(row) && row.isSuggestionCertain),
    skipped: Object.fromEntries(SKIP_REASONS.map((reason) => [reason, findGroups((row) => getSkipReason(row) === reason)])) as Record<
      SkipReason,
      MerchantGroup<T>[]
    >,
  }
}
