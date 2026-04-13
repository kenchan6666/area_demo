import { resolveMessage } from '../../../i18n/messages'
import type { SupportedLocale } from '../../../types/domain'
import type {
  WorkflowStepStatus,
  WorkflowStepData,
} from '../hooks/useWorkflowStepStatus'

interface WorkflowStepListProps {
  stepStatus: WorkflowStepStatus
  stepData: WorkflowStepData
  locale: SupportedLocale
  onStepClick?: (route: string) => void
}

function formatMoney(value: number): string {
  return value.toLocaleString('zh-HK', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
}

function resolveWithN(key: 'dashboardStepRooms' | 'dashboardStepAreaSqft' | 'dashboardStepWorkItems', n: number | string, locale: SupportedLocale): string {
  return resolveMessage(key, locale, 'ui').replace('{n}', String(n))
}

export function WorkflowStepList({ stepStatus, stepData, locale, onStepClick }: WorkflowStepListProps) {
  const steps = [
    {
      index: 1,
      labelKey: 'dashboardStepAreaCalc' as const,
      done: stepStatus.areaCalcDone,
      route: '/area-calculation',
      detail: stepStatus.areaCalcDone && stepData.areaCalc ? (
        <>
          <span className="step-card-info-row">
            <span className="step-card-info-value">{stepData.areaCalc.totalAreaSqft.toFixed(0)}</span>
            <span className="step-card-info-unit">{resolveMessage('dashboardStepAreaSqft', locale, 'ui').replace('{n}', '').trim()}</span>
          </span>
          <span className="step-card-info-row">
            <span className="step-card-info-value">{stepData.areaCalc.roomCount}</span>
            <span className="step-card-info-unit">{resolveWithN('dashboardStepRooms', '', locale).replace('  ', ' ').trim()}</span>
          </span>
        </>
      ) : null,
      detailText: stepStatus.areaCalcDone && stepData.areaCalc
        ? `${stepData.areaCalc.totalAreaSqft.toFixed(0)} sq ft · ${resolveWithN('dashboardStepRooms', stepData.areaCalc.roomCount, locale)}`
        : null,
    },
    {
      index: 2,
      labelKey: 'dashboardStepRenovation' as const,
      done: stepStatus.renovationDone,
      route: '/renovation-selection',
      detail: stepStatus.renovationDone && stepData.renovation ? (
        <>
          <span className="step-card-info-row">
            <span className="step-card-info-value">{stepData.renovation.selectedItemCount}</span>
            <span className="step-card-info-unit">{resolveMessage('dashboardStepWorkItems', locale, 'ui').replace('{n}', '').trim()}</span>
          </span>
        </>
      ) : null,
      detailText: stepStatus.renovationDone && stepData.renovation
        ? resolveWithN('dashboardStepWorkItems', stepData.renovation.selectedItemCount, locale)
        : null,
    },
    {
      index: 3,
      labelKey: 'dashboardStepBudget' as const,
      done: stepStatus.budgetDone,
      route: '/budget',
      detail: stepStatus.budgetDone && stepData.budget ? (
        <>
          <span className="step-card-info-row step-card-info-row--budget">
            <span className="step-card-info-label">{resolveMessage('dashboardStepTotalBudget', locale, 'ui')}</span>
          </span>
          <span className="step-card-info-row">
            <span className="step-card-info-value step-card-info-value--large">
              HK$ {formatMoney(stepData.budget.totalAmount)}
            </span>
          </span>
        </>
      ) : null,
      detailText: stepStatus.budgetDone && stepData.budget
        ? `HK$ ${formatMoney(stepData.budget.totalAmount)}`
        : null,
    },
  ]

  return (
    <div className="workflow-steps-row" role="list">
      {steps.map((step) => (
        <button
          key={step.route}
          type="button"
          role="listitem"
          className={`step-card${step.done ? ' step-card--done' : ''}`}
          onClick={() => onStepClick?.(step.route)}
          aria-label={`${step.index}. ${resolveMessage(step.labelKey, locale, 'ui')}${step.detailText ? ` — ${step.detailText}` : ''}`}
        >
          {/* Header row */}
          <div className="step-card-header">
            <span className={`step-card-badge${step.done ? ' step-card-badge--done' : ''}`}>
              {step.done ? '✓' : step.index}
            </span>
            <span className="step-card-label">
              {resolveMessage(step.labelKey, locale, 'ui')}
            </span>
          </div>

          {/* Info content */}
          <div className="step-card-body">
            {step.done && step.detail ? (
              <div className="step-card-info">{step.detail}</div>
            ) : (
              <span className="step-card-pending">
                {resolveMessage('dashboardStepNotDoneYet', locale, 'ui')}
              </span>
            )}
          </div>

          {/* Status pill */}
          <div className="step-card-footer">
            <span className={`step-card-status${step.done ? ' step-card-status--done' : ''}`}>
              {step.done
                ? resolveMessage('dashboardStepCompleted', locale, 'ui')
                : resolveMessage('dashboardStepPending', locale, 'ui')}
            </span>
          </div>
        </button>
      ))}
    </div>
  )
}
