type AdmissibilityBannerProps = {
  isAdmissible: boolean
  artifactType: string
}

/** Small-claims admissibility banner (FR-038). Renders only when the artifact is admissible. */
export function AdmissibilityBanner({ isAdmissible, artifactType }: AdmissibilityBannerProps) {
  if (!isAdmissible) return null

  return (
    <aside className="admissibility-banner" data-testid="admissibility-banner">
      <p className="admissibility-notice">
        This {artifactType} evidence record meets Hong Kong Small Claims Tribunal
        admissibility requirements.
      </p>
    </aside>
  )
}
