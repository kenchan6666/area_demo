import type { OwnerContractorFixture } from '../ownerFixtures'

type ContractorInfoCardProps = {
  contractor: OwnerContractorFixture
}

export function ContractorInfoCard({ contractor }: ContractorInfoCardProps) {
  const isWarning = contractor.brStatus === 'expired' || contractor.brStatus === 'unverified'
  const isExpiring = contractor.brStatus === 'expiring'

  return (
    <article className="portal-card" data-testid="contractor-info-card">
      <h3>承包商信息</h3>
      <p data-testid="contractor-name">{contractor.name}</p>
      <p
        className={isWarning ? 'metric-critical' : ''}
        data-testid="contractor-br-status"
      >
        {contractor.brStatus === 'valid' && 'BR 已驗證'}
        {contractor.brStatus === 'expiring' && 'BR 即將到期'}
        {contractor.brStatus === 'expired' && 'BR 已過期'}
        {contractor.brStatus === 'unverified' && 'BR 未驗證'}
      </p>
      {isWarning || isExpiring ? (
        <span className="status-pill warning" data-testid="contractor-warning-indicator">
          需要留意
        </span>
      ) : (
        <span className="status-pill" data-testid="contractor-verified-indicator">
          已認證
        </span>
      )}
      <a href={contractor.profileLink}>查看承包商檔案</a>
    </article>
  )
}
