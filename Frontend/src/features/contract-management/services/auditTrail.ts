type AuditActionType =
  | 'create_draft'
  | 'update_clause'
  | 'risk_ack'
  | 'sign_owner'
  | 'sign_contractor'
  | 'upload_evidence'
  | 'delete_evidence'
  | 'generate_bundle'
  | 'add_variation'

export type AuditEventRecord = {
  auditId: string
  caseId: string
  actorId: string
  actionType: AuditActionType
  actionDetail: string
  occurredAt: string
  retentionUntil: string
}

const auditEvents: AuditEventRecord[] = []

export function buildRetentionDate(dateString: string, years = 7) {
  const baseDate = new Date(dateString)
  baseDate.setFullYear(baseDate.getFullYear() + years)
  return baseDate.toISOString().slice(0, 10)
}

export function appendAuditEvent(input: Omit<AuditEventRecord, 'auditId' | 'retentionUntil'>) {
  const record: AuditEventRecord = {
    ...input,
    auditId: `audit-${auditEvents.length + 1}`,
    retentionUntil: buildRetentionDate(input.occurredAt),
  }
  auditEvents.push(record)
  return record
}

export function listAuditEvents(caseId: string) {
  return auditEvents.filter((event) => event.caseId === caseId)
}