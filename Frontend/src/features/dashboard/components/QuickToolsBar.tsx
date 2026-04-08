import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'
import { isActionAllowed, resolveActionState } from '../../access-control/actionResolver'
import type { QuickToolFixture } from '../ownerFixtures'
import { QuickToolActionPanel } from './QuickToolActionPanel'

const FALLBACK_QUICK_TOOLS: QuickToolFixture[] = [
  { key: 'floor_plan', label: '平面圖', routeOrAction: '/floor-plan' },
  { key: 'budget_lock', label: '預算鎖', routeOrAction: 'budget_lock' },
  { key: 'ai_acceptance', label: 'AI驗收', routeOrAction: '/acceptance' },
  { key: 'contract_generate', label: '合同生成', routeOrAction: '/contracts' },
  { key: 'evidence_export', label: '證據導出', routeOrAction: '/evidence' },
]

type QuickToolsBarProps = {
  isBudgetLocked: boolean
  tools?: QuickToolFixture[]
}

export function QuickToolsBar({ isBudgetLocked, tools }: QuickToolsBarProps) {
  const navigate = useNavigate()
  const { runtimeState } = useUiStore()
  const quickTools = tools && tools.length > 0 ? tools : FALLBACK_QUICK_TOOLS
  const [selectedTool, setSelectedTool] = useState<QuickToolFixture | null>(null)

  function isDisabled(tool: QuickToolFixture) {
    if (tool.key === 'budget_lock' && isBudgetLocked) {
      return true
    }

    const behavior = resolveActionState({
      roleType: runtimeState.roleType,
      scopeType: runtimeState.scopeType,
      riskState: runtimeState.riskState,
      verificationState: runtimeState.verificationState,
      actionKey: tool.key,
    })
    return !isActionAllowed(behavior)
  }

  function handleConfirm(tool: QuickToolFixture) {
    setSelectedTool(null)
    if (tool.routeOrAction.startsWith('/')) {
      navigate(tool.routeOrAction)
    }
  }

  return (
    <section className="portal-card mobile-quick-tools" data-testid="quick-tools-bar">
      <h3>{resolveMessage('quickToolsHeading', runtimeState.locale, 'ui')}</h3>
      <div className="right-tools" role="group" aria-label="Quick tools">
        {quickTools.map((tool) => (
          <button
            key={tool.key}
            type="button"
            disabled={isDisabled(tool)}
            aria-label={tool.label}
            onClick={() => setSelectedTool(tool)}
          >
            {tool.label}
          </button>
        ))}
      </div>
      {selectedTool ? (
        <QuickToolActionPanel
          open
          toolKey={selectedTool.key}
          toolLabel={selectedTool.label}
          activeProjectId={runtimeState.activeProjectId}
          isBudgetLocked={isBudgetLocked}
          onClose={() => setSelectedTool(null)}
          onConfirm={() => handleConfirm(selectedTool)}
        />
      ) : null}
    </section>
  )
}