import { useEffect, useMemo } from 'react'

import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'
import { DefectLogTable } from './components/DefectLogTable'
import { useAcceptanceCenterStore } from './state/acceptanceCenterStore'

const CASE_ID = 'accept-case-hk-001'

export function DefectDetailPage() {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const { defects, loadInspectionWorkspace, updateDefect } = useAcceptanceCenterStore()

  useEffect(() => {
    void loadInspectionWorkspace(CASE_ID)
  }, [loadInspectionWorkspace])

  const majorCount = useMemo(() => defects.filter((item) => item.severity === 'major').length, [defects])

  return (
    <section data-testid="defect-detail-page">
      <h2>{resolveMessage('acceptanceDefectDetailTitle', locale, 'ui')}</h2>
      <p>{resolveMessage('acceptanceMajorDefectCount', locale, 'ui').replace('{count}', String(majorCount))}</p>
      <DefectLogTable defects={defects} onStatusChange={(id, status) => void updateDefect(id, status)} />
    </section>
  )
}
