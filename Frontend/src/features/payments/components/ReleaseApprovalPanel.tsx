import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'
import type { ReleaseCheckResult } from '../types/payments.types'

export function ReleaseApprovalPanel({ releaseCheck }: { releaseCheck: ReleaseCheckResult }) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  return (
    <section>
      <h4>{resolveMessage('paymentsReleaseApprovalTitle', locale, 'ui')}</h4>
      <p>
        {resolveMessage('paymentsCanProceedLabel', locale, 'ui')}: {releaseCheck.canProceed
          ? resolveMessage('paymentsCanProceedYes', locale, 'ui')
          : resolveMessage('paymentsCanProceedNo', locale, 'ui')}
      </p>
      {releaseCheck.reasons.length > 0 ? (
        <ul>
          {releaseCheck.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
