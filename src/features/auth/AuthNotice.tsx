interface AuthNoticeProps {
  tone: 'error' | 'info'
  children: string
}

/** Meldung, die nicht zu einem einzelnen Feld gehört */
export function AuthNotice({ tone, children }: AuthNoticeProps) {
  const isError = tone === 'error'
  return (
    <p
      role={isError ? 'alert' : 'status'}
      className={`rounded-2xl p-3 text-sm text-pretty ${
        isError
          ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400'
          : 'bg-indigo-50 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-200'
      }`}
    >
      {children}
    </p>
  )
}
