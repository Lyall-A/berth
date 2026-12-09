import type { JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertCircle, Inbox } from 'lucide-react'
import { ApiError } from '../../api/client'
import { describeApiError } from '../../utils/errors'
import './States.css'

export function Loading(): JSX.Element {
  const { t } = useTranslation()
  return (
    <div className="state-box" role="status">
      <span className="spinner" aria-hidden="true" />
      <p>{t('common.loading')}</p>
    </div>
  )
}

interface ErrorStateProps {
  error: Error | null
  onRetry?: () => void
}

export function ErrorState({ error, onRetry }: ErrorStateProps): JSX.Element {
  const { t } = useTranslation()
  return (
    <div className="state-box state-box--error" role="alert">
      <AlertCircle size={28} strokeWidth={1.5} aria-hidden="true" />
      <p>
        {t(describeApiError(error))}
        {error instanceof ApiError && error.kind === 'api'
          ? ` (${error.code})`
          : ''}
      </p>
      {onRetry && (
        <button type="button" className="btn btn--sm" onClick={onRetry}>
          {t('common.retry')}
        </button>
      )}
    </div>
  )
}

interface EmptyProps {
  message?: string
}

export function Empty({ message }: EmptyProps): JSX.Element {
  const { t } = useTranslation()
  return (
    <div className="state-box">
      <Inbox size={28} strokeWidth={1.5} aria-hidden="true" />
      <p>{message ?? t('common.empty')}</p>
    </div>
  )
}