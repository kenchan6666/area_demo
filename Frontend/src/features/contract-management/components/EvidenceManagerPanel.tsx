import { useState } from 'react'

import type { EvidenceItemRecord, EvidenceType } from '../types'

type EvidenceManagerPanelProps = {
  evidenceItems: EvidenceItemRecord[]
  canUpload: boolean
  onUpload: (type: EvidenceType) => void
  onDelete: (evidenceId: string) => void
}

export function EvidenceManagerPanel({ evidenceItems, canUpload, onUpload, onDelete }: EvidenceManagerPanelProps) {
  const [selectedType, setSelectedType] = useState<EvidenceType>('photo')

  return (
    <section className="cm-card" data-testid="evidence-manager-panel" aria-label="爭議證據管理區">
      <h3>爭議證據管理</h3>

      {evidenceItems.length ? (
        <ul className="cm-list">
          {evidenceItems.map((item) => (
            <li key={item.evidenceId}>
              {item.type} — 保存期至 {item.retentionUntil}
              {item.canDelete ? (
                <div className="cm-actions">
                  <button type="button" onClick={() => onDelete(item.evidenceId)}>
                    刪除
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="cm-status">暫無已上傳的證據。</p>
      )}

      {canUpload ? (
        <div className="status-row">
          <select value={selectedType} onChange={(e) => setSelectedType(e.target.value as EvidenceType)} aria-label="證據類型">
            <option value="photo">相片</option>
            <option value="video">影片</option>
            <option value="contract">合約</option>
            <option value="quotation">報價</option>
            <option value="receipt">收據</option>
            <option value="chat_log">通訊記錄</option>
          </select>
          <button type="button" onClick={() => onUpload(selectedType)}>
            上傳證據
          </button>
        </div>
      ) : null}
    </section>
  )
}
