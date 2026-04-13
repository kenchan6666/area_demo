import { useNavigate } from 'react-router-dom'
import { resolveMessage } from '../../../i18n/messages'
import type { SupportedLocale } from '../../../types/domain'

const ADD_NEW_VALUE = '__add_new__'

interface ProjectEntry {
  projectId: string
  name: string
}

interface ProjectSelectorPanelProps {
  projects: ProjectEntry[]
  activeId: string
  onSelect: (id: string) => void
  locale: SupportedLocale
}

export function ProjectSelectorPanel({ projects, activeId, onSelect, locale }: ProjectSelectorPanelProps) {
  const navigate = useNavigate()

  if (projects.length === 0) {
    return (
      <div className="dashboard-selector-empty">
        <p className="dashboard-selector-empty-text">
          {resolveMessage('dashboardNoProject', locale, 'ui')}
        </p>
        <button
          type="button"
          className="dashboard-selector-cta"
          onClick={() => navigate('/area-calculation')}
        >
          {resolveMessage('dashboardGoToAreaCalc', locale, 'ui')}
        </button>
      </div>
    )
  }

  return (
    <div className="dashboard-selector-wrapper">
      <label htmlFor="dashboard-project-select" className="dashboard-selector-label">
        {resolveMessage('dashboardSelectProject', locale, 'ui')}
      </label>
      <select
        id="dashboard-project-select"
        className="dashboard-selector-select"
        value={activeId}
        onChange={(e) => {
          if (e.target.value === ADD_NEW_VALUE) {
            // Reset visual selection back to current project before navigating
            e.target.value = activeId
            navigate('/area-calculation')
            return
          }
          onSelect(e.target.value)
        }}
      >
        {projects.map((project) => (
          <option key={project.projectId} value={project.projectId}>
            {project.name}
          </option>
        ))}
        <option value={ADD_NEW_VALUE} className="dashboard-selector-add-option">
          {resolveMessage('dashboardAddNewProject', locale, 'ui')}
        </option>
      </select>
    </div>
  )
}
