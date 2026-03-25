import { MobileModal } from '../../../components/MobileModal'

type QuickToolActionPanelProps = {
  open: boolean
  toolLabel: string
  activeProjectId: string
  isBudgetLocked: boolean
  onClose: () => void
  onConfirm: () => void
}

export function QuickToolActionPanel({
  open,
  toolLabel,
  activeProjectId,
  isBudgetLocked,
  onClose,
  onConfirm,
}: QuickToolActionPanelProps) {
  const isBudgetLockFlow = toolLabel === '預算鎖'
  const isContractFlow = toolLabel.includes('合同')
  const isPrimaryBlocked = isBudgetLocked && isContractFlow

  return (
    <MobileModal open={open} onClose={onClose} title={toolLabel}>
      <section data-testid="quick-tool-action-panel">
        <p>目前項目: {activeProjectId}</p>
        {isBudgetLockFlow ? (
          <p>
            {isBudgetLocked
              ? '預算目前已鎖定。你可以啟動解鎖確認流程。'
              : '預算目前可編輯。你可以啟動鎖定流程。'}
          </p>
        ) : (
          <p>此快捷操作會在不離開入口頁版面下啟動相應流程。</p>
        )}
        {isPrimaryBlocked ? <p data-testid="contract-lock-fallback">預算鎖定時無法簽署合同。</p> : null}
        <div className="chatbot-faq-actions">
          <button type="button" onClick={onConfirm} disabled={isPrimaryBlocked}>
            {isBudgetLockFlow ? '確認並繼續' : isContractFlow ? 'Sign Contract' : '前往操作'}
          </button>
          <button type="button" onClick={onClose}>
            取消
          </button>
        </div>
      </section>
    </MobileModal>
  )
}
