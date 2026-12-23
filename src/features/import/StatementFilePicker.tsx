import { useState, type ChangeEvent, type DragEvent } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { RichText } from '../../ui/RichText'

interface StatementFilePickerProps {
  errorMessage: string
  onFileSelected: (file: File) => void
}

/** Anleitung und Auswahl der Datei, am Desktop auch durch Hineinziehen */
export function StatementFilePicker({ errorMessage, onFileSelected }: StatementFilePickerProps) {
  const { t } = useI18n()
  const [isDraggedOver, setIsDraggedOver] = useState(false)

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) onFileSelected(file)
    event.target.value = '' // sonst meldet der Browser dieselbe Datei kein zweites Mal
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault()
    setIsDraggedOver(false)
    const file = event.dataTransfer.files[0]
    if (file) onFileSelected(file)
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault()
        setIsDraggedOver(true)
      }}
      onDragLeave={() => setIsDraggedOver(false)}
      onDrop={handleDrop}
      className="space-y-4 pb-2"
      data-testid="statement-drop-zone"
    >
      <ol className="text-muted list-decimal space-y-1 pl-5 text-sm">
        {t.import.steps.map((step) => (
          <li key={step} className="text-pretty">
            <RichText text={step} />
          </li>
        ))}
      </ol>
      <div
        className={`lg:rounded-3xl lg:border-2 lg:border-dashed lg:p-6 lg:text-center ${isDraggedOver ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10' : 'border-slate-300 dark:border-slate-700'}`}
      >
        <label className="btn-primary w-full cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-indigo-500 lg:w-auto">
          {t.import.chooseFile}
          <input type="file" accept=".csv,text/csv" className="sr-only" onChange={handleChange} aria-label={t.import.file} />
        </label>
        <p className="text-muted mt-2 hidden text-sm lg:block">{t.import.dropFile}</p>
      </div>
      {errorMessage && (
        <p role="alert" className="rounded-2xl bg-rose-50 p-3 text-sm text-pretty text-rose-700 dark:bg-rose-500/10 dark:text-rose-400">
          {errorMessage}
        </p>
      )}
      <p className="text-muted text-xs text-pretty">{t.import.supportedBanks}</p>
    </div>
  )
}
