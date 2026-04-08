import { useUiStore } from '../../../app/store'
import { MobileModal } from '../../../components/MobileModal'
import { resolveMessage } from '../../../i18n/messages'

type QuickToolActionPanelProps = {
  open: boolean
  toolKey: 'floor_plan' | 'budget_lock' | 'ai_acceptance' | 'contract_generate' | 'evidence_export'
  toolLabel: string
  activeProjectId: string
  isBudgetLocked: boolean
  onClose: () => void
  onConfirm: () => void
}

export function QuickToolActionPanel({
  open,
  toolKey,
  toolLabel,
  activeProjectId,
  isBudgetLocked,
  onClose,
  onConfirm,
}: QuickToolActionPanelProps) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const isBudgetLockFlow = toolKey === 'budget_lock'
  const isContractFlow = toolKey === 'contract_generate'
  const isPrimaryBlocked = isBudgetLocked && isContractFlow

  return (
    <MobileModal open={open} onClose={onClose} title={toolLabel}>
      <section data-testid="quick-tool-action-panel">
        <p>
          {resolveMessage('quickToolCurrentProject', locale, 'ui').replace('{projectId}', activeProjectId)}
        </p>
        {isBudgetLockFlow ? (
          <p>
            {isBudgetLocked
              ? resolveMessage('quickToolBudgetLockedState', locale, 'ui')
              : resolveMessage('quickToolBudgetEditableState', locale, 'ui')}
          </p>
        ) : (
          <p>{resolveMessage('quickToolGenericInfo', locale, 'ui')}</p>
        )}
        {isPrimaryBlocked ? <p data-testid="contract-lock-fallback">{resolveMessage('quickToolContractBlocked', locale, 'ui')}</p> : null}
        <div className="chatbot-faq-actions">
          <button type="button" onClick={onConfirm} disabled={isPrimaryBlocked}>
            {isBudgetLockFlow
              ? resolveMessage('quickToolConfirmContinue', locale, 'ui')
              : isContractFlow
                ? resolveMessage('quickToolSignContract', locale, 'ui')
                : resolveMessage('quickToolGoToAction', locale, 'ui')}
          </button>
          <button type="button" onClick={onClose}>
            {resolveMessage('quickToolCancelAction', locale, 'ui')}
          </button>
        </div>
      </section>
    </MobileModal>
  )
}
