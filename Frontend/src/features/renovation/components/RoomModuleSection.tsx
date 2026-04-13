import { useState } from 'react'
import type { RoomRenovationModule } from '../../../types/domain'
import { ItemRow } from './ItemRow'

type Props = {
  module: RoomRenovationModule
  checkedItems: Record<string, boolean>
  unitPreference: 'sqm' | 'sqft'
  onToggle: (key: string, checked: boolean) => void
}

function formatArea(sqm: number, preference: 'sqm' | 'sqft'): string {
  const value = preference === 'sqft' ? sqm * 10.7639 : sqm
  const unit = preference === 'sqft' ? '平方尺' : '平方米'
  return `${value.toFixed(2)} ${unit}`
}

export function RoomModuleSection({ module, checkedItems, unitPreference, onToggle }: Props) {
  const [open, setOpen] = useState(true)

  const checkedCount = module.items.filter((item) => checkedItems[`${module.moduleKey}:${item.id}`]).length
  const hasWarning = module.roomAreaSqm > 0 && module.roomAreaSqm < 1

  return (
    <div className="reno-section portal-card">
      <div className="reno-section-header" onClick={() => setOpen((v) => !v)} role="button" tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && setOpen((v) => !v)}>
        <span className={`reno-section-chevron${open ? ' open' : ''}`}>▶</span>
        <div className="reno-section-title">
          <h3>{module.sectionName}</h3>
          {module.roomName && (
            <p>{module.roomName} · {formatArea(module.roomAreaSqm, unitPreference)}</p>
          )}
        </div>
        <span className={`reno-section-badge${checkedCount > 0 ? ' has-checked' : ''}`}>
          {checkedCount > 0 ? `已选 ${checkedCount} 项` : `共 ${module.items.length} 项`}
        </span>
      </div>

      {open && (
        <div className="reno-section-body">
          {hasWarning && (
            <div className="reno-area-warning">
              ⚠ 面积数据异常（{module.roomAreaSqm.toFixed(2)} 平方米），按面积计价的项目结果可能不准确。
            </div>
          )}
          {module.items.map((item) => (
            <ItemRow
              key={item.id}
              moduleKey={module.moduleKey}
              item={item}
              checked={!!checkedItems[`${module.moduleKey}:${item.id}`]}
              roomAreaSqm={module.roomAreaSqm}
              unitPreference={unitPreference}
              onToggle={onToggle}
            />
          ))}
        </div>
      )}
    </div>
  )
}
