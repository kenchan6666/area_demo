import { useUiStore } from '../../../app/store'
import { selectOwnerDashboardFixture, selectProjectFixtureById } from '../ownerFixtures'

export function ProjectSwitcher() {
  const { runtimeState, setActiveProjectId } = useUiStore()
  const dashboardFixture = selectOwnerDashboardFixture(runtimeState.activeProjectId)
  const projects = dashboardFixture.projects ?? []

  const handleProjectChange = (projectId: string) => {
    setActiveProjectId(projectId)
  }

  return (
    <div className="project-switcher" data-testid="project-switcher">
      <label htmlFor="project-select">Active Project:</label>
      <select
        id="project-select"
        value={runtimeState.activeProjectId}
        onChange={(e) => handleProjectChange(e.target.value)}
      >
        {projects.map((project) => (
          <option key={project.projectId} value={project.projectId}>
            {project.name}
          </option>
        ))}
      </select>
      <div className="project-info">
        {selectProjectFixtureById(runtimeState.activeProjectId)?.name && (
          <span className="project-label">
            {selectProjectFixtureById(runtimeState.activeProjectId)?.name}
          </span>
        )}
      </div>
    </div>
  )
}
