import type { CloseoutPackageRecord } from '../types/acceptanceCenter.types'

type Props = {
  closeoutPackage: CloseoutPackageRecord | null
  onGenerate: () => Promise<void>
}

export function CloseoutPackagePanel({ closeoutPackage, onGenerate }: Props) {
  return (
    <section className="portal-card" data-testid="closeout-package-panel">
      <h3>Closeout Package</h3>
      <button type="button" onClick={() => void onGenerate()}>
        Generate closeout package
      </button>
      <p>Current package: {closeoutPackage?.closeoutPackageId ?? 'none'}</p>
      <p>Status: {closeoutPackage?.exportStatus ?? 'pending'}</p>
    </section>
  )
}
