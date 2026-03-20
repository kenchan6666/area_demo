import { recordUxSignal } from '../services/performanceTelemetry'
import { useSessionTimeoutFlow } from '../services/sessionTimeoutFlow'
import type { OwnerQuickTool } from '../features/dashboard/ownerFixtures'

type QuickToolsRailProps = {
  tools: OwnerQuickTool[]
}

export function QuickToolsRail({ tools }: QuickToolsRailProps) {
  const { warningState } = useSessionTimeoutFlow()

  return (
    <aside className="right-tools" data-testid="owner-quick-tools">
      <h2>Quick Tools</h2>
      {tools.map((tool) => (
        <button
          key={tool.id}
          type="button"
          disabled={warningState.isProtectedActionBlocked}
          onClick={() => {
            recordUxSignal('owner_quick_tool_clicked', { toolId: tool.id })
          }}
        >
          {tool.label}
        </button>
      ))}
      {warningState.isProtectedActionBlocked ? (
        <p>Protected actions are paused until re-authentication completes.</p>
      ) : null}
      <p>Prototype mode: role fixtures and visual states only.</p>
    </aside>
  )
}
