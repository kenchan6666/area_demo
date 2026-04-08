import { useUiStore } from '../../../app/store'
import { resolveFeatureCatalogMessage } from '../../../i18n/featureCatalog'
import type { OwnerContractorFixture } from '../ownerFixtures'

type ContractorInfoCardProps = {
  contractor: OwnerContractorFixture
}

export function ContractorInfoCard({ contractor }: ContractorInfoCardProps) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const isWarning = contractor.brStatus === 'expired' || contractor.brStatus === 'unverified'
  const isExpiring = contractor.brStatus === 'expiring'

  return (
    <article className="portal-card" data-testid="contractor-info-card">
      <h3>{resolveFeatureCatalogMessage('contractorInfoTitle', locale)}</h3>
      <p data-testid="contractor-name">{contractor.name}</p>
      <p
        className={isWarning ? 'metric-critical' : ''}
        data-testid="contractor-br-status"
      >
        {contractor.brStatus === 'valid' && resolveFeatureCatalogMessage('contractorStatusValid', locale)}
        {contractor.brStatus === 'expiring' && resolveFeatureCatalogMessage('contractorStatusExpiring', locale)}
        {contractor.brStatus === 'expired' && resolveFeatureCatalogMessage('contractorStatusExpired', locale)}
        {contractor.brStatus === 'unverified' && resolveFeatureCatalogMessage('contractorStatusUnverified', locale)}
      </p>
      {isWarning || isExpiring ? (
        <span className="status-pill warning" data-testid="contractor-warning-indicator">
          {resolveFeatureCatalogMessage('contractorNeedsAttention', locale)}
        </span>
      ) : (
        <span className="status-pill" data-testid="contractor-verified-indicator">
          {resolveFeatureCatalogMessage('contractorVerified', locale)}
        </span>
      )}
      <a href={contractor.profileLink}>{resolveFeatureCatalogMessage('contractorProfileLink', locale)}</a>
    </article>
  )
}
