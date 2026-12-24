import { useI18n } from '../../i18n/useI18n'

export function PrivacySection({ hasAccount }: { hasAccount: boolean }) {
  const { t } = useI18n()
  return (
    <section className="card space-y-2">
      <h2 className="font-semibold">{t.settings.privacy}</h2>
      <p className="text-muted text-sm text-pretty">{hasAccount ? t.settings.privacyWithAccount : t.settings.privacyWithoutAccount}</p>
    </section>
  )
}
