import { useI18n } from '../../i18n/useI18n'
import { detectMobileSystem, isInstalledAsApp } from '../../ui/deviceCapabilities'
import { RichText } from '../../ui/RichText'

/** Anleitung für den Startbildschirm, nur solange die App dort noch nicht liegt */
export function InstallSection() {
  const { t } = useI18n()
  const system = detectMobileSystem()
  if (!system || isInstalledAsApp()) return null
  return (
    <section className="card space-y-2">
      <h2 className="font-semibold">{t.settings.installTitle}</h2>
      <ol className="text-muted list-decimal space-y-1 pl-5 text-sm">
        {t.settings.installSteps[system].map((step) => (
          <li key={step}>
            <RichText text={step} boldClassName="text-slate-900 dark:text-slate-100" />
          </li>
        ))}
      </ol>
    </section>
  )
}
