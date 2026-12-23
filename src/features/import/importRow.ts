import type { ImportCandidate } from '../../domain/bankStatementImport'
import { getSkipReason } from '../../domain/importGroups'

export interface ImportRow extends ImportCandidate {
  isSelected: boolean
  categoryId: string | null
}

export const createImportRow = (candidate: ImportCandidate): ImportRow => ({
  ...candidate,
  isSelected: getSkipReason(candidate) === null,
  categoryId: candidate.suggestedCategoryId,
})

const isSelectionEdited = (row: ImportRow) => row.isSelected !== (getSkipReason(row) === null)
const isCategoryEdited = (row: ImportRow) => row.categoryId !== row.suggestedCategoryId
export const isRowEdited = (row: ImportRow) => isSelectionEdited(row) || isCategoryEdited(row)

/** Behält eigene Änderungen, wenn dieselbe Datei mit anderer Währung noch einmal gelesen wird */
export function keepEdits(rows: ImportRow[], previousRows: ImportRow[]): ImportRow[] {
  return rows.map((row, index) => {
    const previous = previousRows[index]
    if (!previous || previous.note !== row.note || previous.kind !== row.kind) return row
    return {
      ...row,
      isSelected: isSelectionEdited(previous) ? previous.isSelected : row.isSelected,
      categoryId: isCategoryEdited(previous) ? previous.categoryId : row.categoryId,
    }
  })
}
