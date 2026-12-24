import { PASSWORD_RULES } from '../../domain/passwordRules'
import { useI18n } from '../../i18n/useI18n'

export const PASSWORD_REQUIREMENTS_ID = 'password-requirements'

/** Zeigt beim Tippen, welche Passwort-Anforderungen schon erfüllt sind */
export function PasswordRequirements({ password }: { password: string }) {
  const { t } = useI18n()
  return (
    <ul id={PASSWORD_REQUIREMENTS_ID} aria-label={t.auth.requirements} className="mt-2 space-y-1 px-1 text-sm">
      {PASSWORD_RULES.map(({ id, isMet }) => {
        const isRuleMet = isMet(password)
        return (
          <li key={id} className={`flex items-center gap-2 ${isRuleMet ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted'}`}>
            <span aria-hidden="true" className="w-4 text-center">
              {isRuleMet ? '✓' : '○'}
            </span>
            {t.auth.rules[id]}
            <span className="sr-only">{isRuleMet ? t.auth.requirementMet : t.auth.requirementMissing}</span>
          </li>
        )
      })}
    </ul>
  )
}
