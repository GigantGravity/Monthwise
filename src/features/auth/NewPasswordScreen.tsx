import { useState, type FormEvent } from 'react'
import { changePassword } from '../../data/auth'
import { useI18n } from '../../i18n/useI18n'
import { RichText } from '../../ui/RichText'
import { AuthLayout } from './AuthLayout'
import { AuthNotice } from './AuthNotice'
import { PASSWORD_FIELD_ID, PasswordField, isPasswordAccepted } from './PasswordField'
import { useAuthRequest } from './useAuthRequest'

interface NewPasswordScreenProps {
  email: string
  onDone: () => void
}

/** Öffnet sich über den Link zum Zurücksetzen, man ist dann schon angemeldet */
export function NewPasswordScreen({ email, onDone }: NewPasswordScreenProps) {
  const { t } = useI18n()
  const [password, setPassword] = useState('')
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [isChanged, setIsChanged] = useState(false)
  const { run, isRunning, errorText } = useAuthRequest()

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setIsSubmitted(true)
    if (!isPasswordAccepted(password, true)) return document.getElementById(PASSWORD_FIELD_ID)?.focus()
    if (await run(() => changePassword(password))) setIsChanged(true)
  }

  if (isChanged) {
    return (
      <AuthLayout>
        <section className="card space-y-4">
          <div role="status" className="space-y-2">
            <h2 className="text-lg font-semibold">{t.auth.passwordChanged}</h2>
            <p className="text-pretty">{t.auth.passwordChangedHint}</p>
          </div>
          <button onClick={onDone} className="btn-primary w-full">
            {t.auth.openApp}
          </button>
        </section>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <form onSubmit={handleSubmit} noValidate className="card space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">{t.auth.newPassword}</h2>
          <p className="text-muted text-sm wrap-anywhere">
            <RichText text={t.auth.newPasswordHint(email)} />
          </p>
        </div>
        {/* Unsichtbar, damit der Passwortmanager das neue Passwort dem richtigen Konto zuordnet */}
        <input type="email" autoComplete="username" value={email} readOnly hidden />
        <PasswordField label={t.auth.newPassword} value={password} onChange={setPassword} isNew isSubmitted={isSubmitted} />
        {errorText && <AuthNotice tone="error">{errorText}</AuthNotice>}
        <button className="btn-primary w-full" disabled={isRunning}>
          {isRunning ? t.auth.submitting : t.auth.savePassword}
        </button>
        <button type="button" onClick={onDone} className="btn-ghost w-full">
          {t.auth.keepPassword}
        </button>
      </form>
    </AuthLayout>
  )
}
