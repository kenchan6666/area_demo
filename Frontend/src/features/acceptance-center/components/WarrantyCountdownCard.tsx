import type { WarrantyRecord } from '../types/acceptanceCenter.types'

type Props = {
  warrantyRecord: WarrantyRecord | null
  daysToExpiry: number | null
  onSave: () => Promise<void>
}

export function WarrantyCountdownCard({ warrantyRecord, daysToExpiry, onSave }: Props) {
  return (
    <section className="portal-card" data-testid="warranty-countdown-card">
      <h3>Warranty Handover</h3>
      <p>Coverage: {(warrantyRecord?.coverageItems ?? []).join(', ') || 'not set'}</p>
      <p>Days to expiry: {daysToExpiry ?? '-'}</p>
      <button type="button" onClick={() => void onSave()}>
        Save warranty handover
      </button>
    </section>
  )
}
