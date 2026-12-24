/** Fehlermeldung direkt unter dem Feld, `id` verbindet beide für Screenreader */
export function FieldError({ id, children }: { id: string; children: string }) {
  return (
    <p id={id} role="alert" className="mt-1 text-sm text-rose-700 dark:text-rose-400">
      {children}
    </p>
  )
}
