import { PASSWORD_RULES } from '../../domain/passwordRules'
import { useI18n } from '../../i18n/useI18n'

interface PasswordRequirementsProps {
  password: string
  passwordConfirmation: string
}

/** Zeigt beim Tippen, welche Passwort-Anforderungen schon erfüllt sind */
export function PasswordRequirements({ password, passwordConfirmation }: PasswordRequirementsProps) {
  const { t } = useI18n()
  const requirements = [
    ...PASSWORD_RULES.map((rule) => ({ label: t.auth.rules[rule.id], isMet: rule.isMet(password) })),
    { label: t.auth.passwordsMatch, isMet: password.length > 0 && password === passwordConfirmation },
  ]

  return (
    <ul id="password-requirements" aria-label={t.auth.requirements} className="space-y-1 px-1 text-sm">
      {requirements.map(({ label, isMet }) => (
        <li
          key={label}
          className={`flex items-center gap-2 ${isMet ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}
        >
          <span aria-hidden="true" className="w-4 text-center">
            {isMet ? '✓' : '○'}
          </span>
          {label}
          <span className="sr-only">{isMet ? t.auth.requirementMet : t.auth.requirementMissing}</span>
        </li>
      ))}
    </ul>
  )
}
