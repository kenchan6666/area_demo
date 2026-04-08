interface AuditEvent {
  id: string
  projectId: string
  type: string
  actorId: string
  createdAt: string
  details: Record<string, unknown>
}

const auditByProject = new Map<string, AuditEvent[]>()

function nextEventId(projectId: string): string {
  const total = (auditByProject.get(projectId) ?? []).length + 1
  return `audit-${projectId}-${String(total).padStart(4, '0')}`
}

export function appendAuditEvent(
  projectId: string,
  type: string,
  actorId: string,
  details: Record<string, unknown>,
): AuditEvent {
  const event: AuditEvent = {
    id: nextEventId(projectId),
    projectId,
    type,
    actorId,
    createdAt: new Date().toISOString(),
    details,
  }

  const existing = auditByProject.get(projectId) ?? []
  auditByProject.set(projectId, [...existing, event])
  return event
}

export function listAuditEvents(projectId: string): AuditEvent[] {
  return [...(auditByProject.get(projectId) ?? [])]
}

export function clearAuditEvents(projectId: string): void {
  auditByProject.delete(projectId)
}

export type { AuditEvent }
