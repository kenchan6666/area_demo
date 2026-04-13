import { resolveMessage } from '../../../i18n/messages'
import type { SupportedLocale } from '../../../types/domain'

interface ProjectProgressSummary {
  completedCount: number
  totalCount: number
  completionRate: number
  hasData: boolean
}

interface ProjectProgressPieProps {
  summary: ProjectProgressSummary
  projectNotStarted: boolean
  locale: SupportedLocale
}

const RADIUS = 40
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const SIZE = 120

function resolveSummaryText(
  projectNotStarted: boolean,
  summary: ProjectProgressSummary,
  locale: SupportedLocale,
): string {
  if (projectNotStarted) {
    return resolveMessage('dashboardProjectNotStarted', locale, 'ui')
  }
  return resolveMessage('dashboardCompletedOf', locale, 'ui')
    .replace('{n}', String(summary.completedCount))
    .replace('{m}', String(summary.totalCount))
}

export function ProjectProgressPie({ summary, projectNotStarted, locale }: ProjectProgressPieProps) {
  if (!summary.hasData) {
    return (
      <div className="dashboard-pie-wrapper dashboard-pie-no-data">
        <div className="dashboard-pie-no-data-icon" aria-hidden="true">○</div>
        <p className="dashboard-pie-no-data-text">
          {resolveMessage('dashboardNoProgressData', locale, 'ui')}
        </p>
      </div>
    )
  }

  const rate = summary.completionRate
  const completedArc = rate * CIRCUMFERENCE
  const remainingArc = CIRCUMFERENCE - completedArc
  const pct = Math.round(rate * 100)
  const summaryText = resolveSummaryText(projectNotStarted, summary, locale)

  return (
    <div className="dashboard-pie-wrapper">
      <div className="dashboard-pie-chart" aria-label={summaryText}>
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          width={SIZE}
          height={SIZE}
          role="img"
          aria-hidden="true"
        >
          {/* background track */}
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="var(--b-200, #e5e7eb)"
            strokeWidth={12}
          />
          {/* progress arc */}
          {rate > 0 && (
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke="var(--brand-primary, #2563eb)"
              strokeWidth={12}
              strokeDasharray={`${completedArc} ${remainingArc}`}
              strokeLinecap="round"
              transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            />
          )}
          {/* center label */}
          <text
            x={SIZE / 2}
            y={SIZE / 2 + 6}
            textAnchor="middle"
            fontSize={18}
            fontWeight="700"
            fill="var(--t-900, #111827)"
            fontFamily="inherit"
          >
            {pct}%
          </text>
        </svg>
      </div>

      <p className={`dashboard-pie-summary${projectNotStarted ? ' dashboard-pie-not-started' : ''}`}>
        {summaryText}
      </p>
    </div>
  )
}
