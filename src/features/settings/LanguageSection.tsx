import { setLanguagePreference } from '../../i18n/language'
import { useI18n, useLanguagePreference } from '../../i18n/useI18n'
import { SegmentedControl } from '../../ui/SegmentedControl'

export function LanguageSection() {
  const { t } = useI18n()
  const languagePreference = useLanguagePreference()
  return (
    <section className="card space-y-3" aria-label={t.settings.language}>
      <h2 className="font-semibold">{t.settings.language}</h2>
      <SegmentedControl
        // Sprachen stehen in ihrer eigenen Sprache da, damit man sie immer wiederfindet
        options={[
          { value: 'system', label: t.settings.system },
          { value: 'de', label: 'Deutsch' },
          { value: 'en', label: 'English' },
        ]}
        value={languagePreference}
        onChange={setLanguagePreference}
      />
      <p className="text-xs text-slate-400">{t.settings.languageHint}</p>
    </section>
  )
}
