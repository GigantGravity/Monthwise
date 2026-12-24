import { useState, type FormEvent } from 'react'
import { resendConfirmationEmail, signIn, signUp } from '../../data/auth'
import { isEmailValid } from '../../domain/emailAddress'
import { useI18n } from '../../i18n/useI18n'
import { SegmentedControl } from '../../ui/SegmentedControl'
import { AuthNotice } from './AuthNotice'
import { EMAIL_FIELD_ID, EmailField } from './EmailField'
import { PASSWORD_FIELD_ID, PasswordField, isPasswordAccepted } from './PasswordField'
import { useAuthRequest } from './useAuthRequest'

type AuthMode = 'signIn' | 'signUp'

interface CredentialsFormProps {
  email: string
  onEmailChange: (email: string) => void
  onForgotPassword: () => void
  onConfirmationSent: () => void
}

/** Anmelden und Registrieren */
export function CredentialsForm({ email, onEmailChange, onForgotPassword, onConfirmationSent }: CredentialsFormProps) {
  const { t } = useI18n()
  const [mode, setMode] = useState<AuthMode>('signIn')
  const [password, setPassword] = useState('')
  const [isSubmitted, setIsSubmitted] = useState(false)
  const { run, isRunning, errorCode, errorText, clearError } = useAuthRequest()
  const isSignUp = mode === 'signUp'

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode)
    setIsSubmitted(false)
    clearError()
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setIsSubmitted(true)
    clearError()
    if (!isEmailValid(email)) return document.getElementById(EMAIL_FIELD_ID)?.focus()
    if (!isPasswordAccepted(password, isSignUp)) return document.getElementById(PASSWORD_FIELD_ID)?.focus()
    if (!isSignUp) return void (await run(() => signIn(email.trim(), password)))
    const result = await run(() => signUp(email.trim(), password))
    if (result?.needsEmailConfirmation) onConfirmationSent()
  }

  async function handleResend() {
    if (await run(() => resendConfirmationEmail(email.trim()))) onConfirmationSent()
  }

  return (
    // Eigene Prüfung statt der Browser-Blasen: einheitlich in der Sprache der App und streng bei der E-Mail-Endung
    <form onSubmit={handleSubmit} noValidate className="card space-y-4">
      <SegmentedControl
        label={t.auth.signInOrSignUp}
        options={[
          { value: 'signIn', label: t.auth.signIn },
          { value: 'signUp', label: t.auth.signUp },
        ]}
        value={mode}
        onChange={changeMode}
      />
      <EmailField value={email} onChange={onEmailChange} isSubmitted={isSubmitted} />
      <PasswordField label={t.auth.password} value={password} onChange={setPassword} isNew={isSignUp} isSubmitted={isSubmitted} />
      {errorText && <AuthNotice tone="error">{errorText}</AuthNotice>}
      {errorCode === 'emailNotConfirmed' && (
        <button type="button" onClick={handleResend} disabled={isRunning} className="btn-ghost w-full">
          {t.auth.resendConfirmation}
        </button>
      )}
      <button className="btn-primary w-full" disabled={isRunning}>
        {isRunning ? t.auth.submitting : isSignUp ? t.auth.createAccount : t.auth.signIn}
      </button>
      {isSignUp ? (
        <p className="text-muted text-sm text-pretty">{t.auth.privacyHint}</p>
      ) : (
        <button
          type="button"
          onClick={onForgotPassword}
          className="-my-2 min-h-11 w-full text-sm font-semibold text-indigo-600 dark:text-indigo-400"
        >
          {t.auth.forgotPassword}
        </button>
      )}
    </form>
  )
}
