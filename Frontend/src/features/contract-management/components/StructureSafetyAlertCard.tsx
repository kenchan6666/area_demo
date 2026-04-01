import type { StructureAlertRecord } from '../types'

type StructureSafetyAlertCardProps = {
  alert: StructureAlertRecord
}

export function StructureSafetyAlertCard({ alert }: StructureSafetyAlertCardProps) {
  return (
    <section className="cm-card" role="alert" data-testid="structure-safety-alert" aria-label="結構安全提示">
      <h3>⚠ 結構安全提示</h3>
      <p>{alert.legalNotice}</p>
      <ul className="cm-list">
        {alert.requiresAuthorityApproval ? <li>須先獲相關部門批准</li> : null}
        {alert.requiresRegisteredContractor ? <li>須由註冊承建商施工</li> : null}
      </ul>
    </section>
  )
}
