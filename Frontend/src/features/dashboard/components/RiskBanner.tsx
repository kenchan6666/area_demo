import type { OwnerDashboardRiskFixture } from '../ownerFixtures'

type RiskBannerProps = {
  risk: OwnerDashboardRiskFixture
}

export function RiskBanner({ risk }: RiskBannerProps) {
  const riskClass = `risk-${risk.level}`

  return (
    <section className={`risk-banner ${riskClass}`} data-testid="owner-risk-banner">
      <div>
        <p className="eyebrow">Live Risk Signal</p>
        <strong>{risk.title}</strong>
        <p>{risk.message}</p>
      </div>
    </section>
  )
}
