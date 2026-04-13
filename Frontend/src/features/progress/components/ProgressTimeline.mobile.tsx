import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'

export function ProgressTimelineMobile() {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  const progressItems = [
    {
      stage: locale === 'en' ? 'Demolition' : '拆除工程',
      status: locale === 'en' ? 'Completed' : resolveMessage('progressCellCompleted', locale, 'ui'),
      note: locale === 'en' ? 'Signed off by owner' : '業主已確認',
    },
    {
      stage: locale === 'en' ? 'Electrical rough-in' : '電氣粗裝',
      status: locale === 'en' ? 'Warning' : '警告',
      note: locale === 'en' ? '3-day delay flagged' : '已標記 3 天延誤',
    },
    {
      stage: locale === 'en' ? 'Finish carpentry' : '木工收口',
      status: locale === 'en' ? 'Planned' : '計劃中',
      note: locale === 'en' ? 'Awaiting material delivery' : '等待材料送達',
    },
  ]

  return (
    <section className="portal-card progress-mobile-timeline" data-testid="progress-mobile-timeline">
      <h3>{resolveMessage('progressTimelineMobileTitle', locale, 'ui')}</h3>
      <div className="mobile-timeline-list">
        {progressItems.map((item) => (
          <article key={item.stage} className="timeline-card">
            <strong>{item.stage}</strong>
            <span className="status-pill warning">{item.status}</span>
            <p>{item.note}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
