import type { CheckInRecord } from '../types/timeline'

export function CheckInHistoryPanel({ checkIns }: { checkIns: CheckInRecord[] }) {
  return (
    <section className="portal-card">
      <h3>打卡紀錄</h3>
      <ul className="simple-list">
        {checkIns.map((checkIn) => (
          <li key={checkIn.checkInId}>
            {checkIn.itemCode} · {checkIn.progressPercent}% · {checkIn.updatedAt}
          </li>
        ))}
        {!checkIns.length ? <li>暫無打卡紀錄</li> : null}
      </ul>
    </section>
  )
}
