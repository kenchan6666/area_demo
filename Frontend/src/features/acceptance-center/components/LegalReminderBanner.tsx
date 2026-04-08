import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'

export function LegalReminderBanner() {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  return (
    <section className="portal-card" data-testid="legal-reminder-banner">
      <h3>{resolveMessage('acceptanceLegalRemindersTitle', locale, 'ui')}</h3>
      <ul>
        <li>{resolveMessage('acceptanceLegalReminder1', locale, 'ui')}</li>
        <li>{resolveMessage('acceptanceLegalReminder2', locale, 'ui')}</li>
        <li>{resolveMessage('acceptanceLegalReminder3', locale, 'ui')}</li>
        <li>{resolveMessage('acceptanceLegalReminder4', locale, 'ui')}</li>
      </ul>
    </section>
  )
}
