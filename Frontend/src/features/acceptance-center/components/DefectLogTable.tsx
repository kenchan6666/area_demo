import type { DefectItemRecord } from '../types/acceptanceCenter.types'

type Props = {
  defects: DefectItemRecord[]
  onStatusChange: (defectId: string, status: DefectItemRecord['status']) => void
}

const STATUS: DefectItemRecord['status'][] = ['open', 'in_repair', 'pending_recheck', 'closed']

export function DefectLogTable({ defects, onStatusChange }: Props) {
  return (
    <section className="portal-card" data-testid="defect-log-table">
      <h3>Defect Log</h3>
      <table>
        <thead>
          <tr>
            <th>Description</th>
            <th>Severity</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {defects.map((defect) => (
            <tr key={defect.defectId}>
              <td>{defect.description}</td>
              <td>{defect.severity}</td>
              <td>
                <select
                  aria-label={`status-${defect.defectId}`}
                  value={defect.status}
                  onChange={(event) => onStatusChange(defect.defectId, event.target.value as DefectItemRecord['status'])}
                >
                  {STATUS.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
