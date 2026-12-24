import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { CategoryIcon } from '../../ui/CategoryIcon'

/** Rahmen aller Seiten rund um das Konto: am Desktop stehen die Vorteile neben dem Formular */
export function AuthLayout({ hasBenefits = false, children }: { hasBenefits?: boolean; children: ReactNode }) {
  const { t } = useI18n()
  const benefits = [
    { icon: 'chart', text: t.auth.benefits.overview },
    { icon: 'receipt', text: t.auth.benefits.capture },
    { icon: 'shield', text: t.auth.benefits.privacy },
  ]
  return (
    <main
      className={`safe-top mx-auto grid min-h-dvh w-full max-w-md content-center gap-5 px-4 pb-8 ${
        hasBenefits ? 'lg:max-w-5xl lg:grid-cols-[1fr_26rem] lg:items-center lg:gap-16 lg:px-10' : ''
      }`}
    >
      <header className="px-1">
        <div className="flex items-center gap-3">
          <img
            src={`${import.meta.env.BASE_URL}favicon.svg`}
            alt=""
            className={`h-12 w-12 rounded-xl dark:ring-1 dark:ring-white/15 ${hasBenefits ? 'lg:h-16 lg:w-16 lg:rounded-2xl' : ''}`}
          />
          <div>
            <h1 className={`text-2xl font-bold tracking-tight ${hasBenefits ? 'lg:text-4xl' : ''}`}>Monthwise</h1>
            <p className={`text-muted text-sm ${hasBenefits ? 'lg:text-lg' : ''}`}>{t.auth.tagline}</p>
          </div>
        </div>
        {hasBenefits && (
          <ul className="mt-4 space-y-1.5 lg:mt-10 lg:space-y-5">
            {benefits.map(({ icon, text }) => (
              <li key={icon} className="flex items-center gap-3 text-sm font-medium lg:text-lg">
                <CategoryIcon category={{ icon }} size="tiny" />
                {text}
              </li>
            ))}
          </ul>
        )}
      </header>
      <div className="space-y-4">{children}</div>
    </main>
  )
}
