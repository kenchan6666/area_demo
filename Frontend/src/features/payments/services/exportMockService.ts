import { getWorkspace } from '../state/paymentsStore'

export function getPaymentEvidenceTimeline(projectId: string) {
  const workspace = getWorkspace()
  return {
    timeline: workspace.evidenceTimeline,
    retentionPolicy: {
      retentionYears: 7,
      retentionComputedFrom: 'transaction_completed_or_dispute_closed',
      projectId,
    },
  }
}

export function exportPaymentEvidencePack(
  projectId: string,
  format: 'csv' | 'pdf' | 'project_archive',
): { exportRef: string; status: 'ready' | 'failed'; generatedAt: string } {
  const ref = `${projectId}-${format}-${Date.now()}`
  return {
    exportRef: ref,
    status: 'ready',
    generatedAt: new Date().toISOString(),
  }
}
