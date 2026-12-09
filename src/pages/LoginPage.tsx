import { useState, type FormEvent, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { Anchor, KeyRound, Lock } from 'lucide-react'
import { normalizeBaseUrl } from '../api/client'
import { useAuthStore } from '../stores/auth'
import { describeApiError } from '../utils/errors'
import './LoginPage.css'

type AuthMethod = 'apiKey' | 'password'

export function LoginPage(): JSX.Element {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const status = useAuthStore((state) => state.status)
  const lastError = useAuthStore((state) => state.lastError)
  const connect = useAuthStore((state) => state.connect)
  const [serverUrl, setServerUrl] = useState('')
  const [username, setUsername] = useState('')
  const [method, setMethod] = useState<AuthMethod>('apiKey')
  const [credential, setCredential] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)

  const connecting = status === 'connecting'

  async function onSubmit(event: FormEvent): Promise<void> {
    event.preventDefault()
    setValidationError(null)
    if (!normalizeBaseUrl(serverUrl)) {
      setValidationError(t('login.invalidUrl'))
      return
    }
    if (!username.trim() || !credential.trim()) {
      setValidationError(t('login.missingFields'))
      return
    }
    const error = await connect({
      baseUrl: serverUrl,
      username: username.trim(),
      ...(method === 'apiKey'
        ? { apiKey: credential.trim() }
        : { password: credential }),
    })
    if (!error) navigate('/')
  }

  function switchMethod(next: AuthMethod): void {
    if (next === method) return
    setMethod(next)
    setCredential('')
    setValidationError(null)
  }

  const errorMessage = validationError ?? (lastError ? t(describeApiError(lastError)) : null)

  return (
    <main className="login-page">
      <div className="login-card">
        <header className="login-header">
          <Anchor size={30} strokeWidth={1.5} className="login-logo" aria-hidden="true" />
          <h1 className="login-title">{t('app.name')}</h1>
          <p className="login-subtitle">{t('login.subtitle')}</p>
        </header>

        <form className="login-form" onSubmit={(event) => void onSubmit(event)}>
          <label className="login-field">
            <span className="login-label">
              {t('login.serverUrl')}
            </span>
            <input
              id="login-server-url"
              className="input"
              type="text"
              inputMode="url"
              value={serverUrl}
              onChange={(event) => setServerUrl(event.target.value)}
              placeholder={t('login.serverUrlPlaceholder')}
              autoComplete="url"
            />
          </label>

          <label className="login-field">
            <span className="login-label">
              {t('login.username')}
            </span>
            <input
              id="login-username"
              className="input"
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder={t('login.usernamePlaceholder')}
              autoComplete="username"
            />
          </label>

          <div className="login-field">
            <span className="login-label" id="login-auth-method-label">
              {t('login.authMethod')}
            </span>
            <div className="login-segmented" role="group" aria-labelledby="login-auth-method-label">
              <button
                type="button"
                className={method === 'apiKey' ? 'login-segment login-segment--active' : 'login-segment'}
                aria-pressed={method === 'apiKey'}
                onClick={() => switchMethod('apiKey')}
              >
                <KeyRound size={15} strokeWidth={1.75} aria-hidden="true" />
                {t('login.apiKey')}
              </button>
              <button
                type="button"
                className={method === 'password' ? 'login-segment login-segment--active' : 'login-segment'}
                aria-pressed={method === 'password'}
                onClick={() => switchMethod('password')}
              >
                <Lock size={15} strokeWidth={1.75} aria-hidden="true" />
                {t('login.password')}
              </button>
            </div>
          </div>

          <label className="login-field">
            <span className="login-label">
              {method === 'apiKey' ? t('login.apiKey') : t('login.password')}
            </span>
            <input
              id="login-credential"
              className="input"
              type={method === 'apiKey' ? 'text' : 'password'}
              value={credential}
              onChange={(event) => setCredential(event.target.value)}
              placeholder={method === 'apiKey' ? t('login.apiKeyPlaceholder') : t('login.passwordPlaceholder')}
              autoComplete={method === 'apiKey' ? 'off' : 'current-password'}
            />
          </label>

          {method === 'apiKey' && <p className="login-hint">{t('login.apiKeyHint')}</p>}

          {errorMessage && (
            <p className="login-error" role="alert">
              {errorMessage}
            </p>
          )}

          <button type="submit" className="btn btn--primary login-submit" disabled={connecting}>
            {connecting ? t('login.connecting') : t('login.connect')}
          </button>
        </form>
      </div>
    </main>
  )
}