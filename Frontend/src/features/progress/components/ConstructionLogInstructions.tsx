import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'

export function ConstructionLogInstructions() {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  return (
    <section className="portal-card">
      <h3>{resolveMessage('constructionLogTitle', locale, 'ui')}</h3>
      <ol>
        <li>{resolveMessage('constructionLogStep1', locale, 'ui')}</li>
        <li>{resolveMessage('constructionLogStep2', locale, 'ui')}</li>
        <li>{resolveMessage('constructionLogStep3', locale, 'ui')}</li>
      </ol>
    </section>
  )
}
