import type { EvidenceBundleRecord } from '../types'

type EvidenceBundlePanelProps = {
  bundle: EvidenceBundleRecord | null
  generating: boolean
  onGenerate: () => void
}

export function EvidenceBundlePanel({ bundle, generating, onGenerate }: EvidenceBundlePanelProps) {
  return (
    <section className="cm-card" data-testid="evidence-bundle-panel" aria-label="證據包摘要區">
      <h3>證據包摘要</h3>
      <button type="button" onClick={onGenerate} disabled={generating}>
        {generating ? '生成中…' : '生成證據包'}
      </button>

      {bundle ? (
        <dl className="contract-meta" style={{ marginTop: '0.7rem' }}>
          <div>
            <dt>生成時間</dt>
            <dd>{bundle.generatedAt}</dd>
          </div>
          <div>
            <dt>案件</dt>
            <dd>{bundle.summary.caseTitle}</dd>
          </div>
          <div>
            <dt>爭議階段</dt>
            <dd>{bundle.summary.disputeStage}</dd>
          </div>
          <div>
            <dt>證據數量</dt>
            <dd>
              {Object.entries(bundle.summary.evidenceCountByType)
                .map(([type, count]) => `${type}: ${count}`)
                .join('、')}
            </dd>
          </div>
        </dl>
      ) : null}
    </section>
  )
}
