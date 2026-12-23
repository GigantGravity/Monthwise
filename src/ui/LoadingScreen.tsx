import { useI18n } from '../i18n/useI18n'
export function LoadingScreen() {
  const { t } = useI18n()
  return (
    <div className="grid min-h-dvh place-items-center" aria-label={t.common.loading}>
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
    </div>
  )
}
