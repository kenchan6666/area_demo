import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'

export function LegalDisclaimer() {
  const { runtimeState } = useUiStore()

  return (
    <p className="contract-legal-disclaimer" data-testid="contract-legal-disclaimer">
      {resolveMessage('contractManagementDisclaimer', runtimeState.locale, 'legal')}
    </p>
  )
}