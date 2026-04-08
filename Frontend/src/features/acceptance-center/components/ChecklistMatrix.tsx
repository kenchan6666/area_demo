import type { ChecklistItemRecord, ChecklistOutcome } from '../types/acceptanceCenter.types'

type Props = {
  items: ChecklistItemRecord[]
  onChange: (checklistItemId: string, outcome: ChecklistOutcome) => void
}

const OUTCOMES: ChecklistOutcome[] = ['pass', 'minor_defect', 'major_defect', 'not_applicable']

export function ChecklistMatrix({ items, onChange }: Props) {
  return (
    <section className="portal-card" data-testid="checklist-matrix">
      <h3>Inspection Checklist</h3>
      <table>
        <thead>
          <tr>
            <th>Room</th>
            <th>Trade</th>
            <th>Outcome</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.checklistItemId}>
              <td>{item.room}</td>
              <td>{item.tradeCategory}</td>
              <td>
                <select
                  aria-label={`outcome-${item.checklistItemId}`}
                  value={item.outcome}
                  onChange={(event) => onChange(item.checklistItemId, event.target.value as ChecklistOutcome)}
                >
                  {OUTCOMES.map((outcome) => (
                    <option key={outcome} value={outcome}>
                      {outcome}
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
