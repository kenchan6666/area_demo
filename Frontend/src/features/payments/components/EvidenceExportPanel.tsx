import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'

export function EvidenceExportPanel({ onExport }: { onExport: (format: 'csv' | 'pdf' | 'project_archive') => void }) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  return (
    <section>
      <h4>{resolveMessage('paymentsEvidenceExportTitle', locale, 'ui')}</h4>
      <button type="button" onClick={() => onExport('csv')}>{resolveMessage('paymentsExportCsv', locale, 'ui')}</button>
      <button type="button" onClick={() => onExport('pdf')}>{resolveMessage('paymentsExportPdf', locale, 'ui')}</button>
      <button type="button" onClick={() => onExport('project_archive')}>{resolveMessage('paymentsExportArchive', locale, 'ui')}</button>
    </section>
  )
}
