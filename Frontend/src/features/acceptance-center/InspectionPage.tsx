import { useEffect } from 'react'

import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'
import { ChecklistMatrix } from './components/ChecklistMatrix'
import { DefectCreateForm } from './components/DefectCreateForm'
import { DefectLogTable } from './components/DefectLogTable'
import { useAcceptanceCenterStore } from './state/acceptanceCenterStore'

const CASE_ID = 'accept-case-hk-001'

export function InspectionPage() {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const {
    checklistItems,
    defects,
    loadInspectionWorkspace,
    updateChecklist,
    createDefect,
    updateDefect,
  } = useAcceptanceCenterStore()

  useEffect(() => {
    void loadInspectionWorkspace(CASE_ID)
  }, [loadInspectionWorkspace])

  return (
    <section data-testid="inspection-page">
      <h2>{resolveMessage('acceptanceInspectionTitle', locale, 'ui')}</h2>
      <ChecklistMatrix items={checklistItems} onChange={(id, outcome) => void updateChecklist(id, outcome)} />
      <DefectCreateForm onCreate={(payload) => createDefect(CASE_ID, payload)} />
      <DefectLogTable defects={defects} onStatusChange={(id, status) => void updateDefect(id, status)} />
    </section>
  )
}
