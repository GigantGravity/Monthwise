import { useI18n } from '../../i18n/useI18n'
import { SegmentedControl } from '../../ui/SegmentedControl'
import { useThemePreference } from '../../ui/theme'

export function AppearanceSection() {
  const { t } = useI18n()
  const [themePreference, setThemePreference] = useThemePreference()
  return (
    <section className="space-y-2 pt-4" aria-label={t.settings.appearance}>
      <h2 className="font-semibold">{t.settings.appearance}</h2>
      <SegmentedControl
        label={t.settings.appearance}
        options={[
          { value: 'system', label: t.settings.system },
          { value: 'light', label: t.settings.light },
          { value: 'dark', label: t.settings.dark },
        ]}
        value={themePreference}
        onChange={setThemePreference}
      />
    </section>
  )
}
