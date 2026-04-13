import { useState } from 'react'
import type { RenovationItem } from '../../../types/domain'

const SQM_TO_SQFT = 10.7639

type Props = {
  moduleKey: string
  item: RenovationItem
  checked: boolean
  roomAreaSqm: number
  unitPreference: 'sqm' | 'sqft'
  onToggle: (key: string, checked: boolean) => void
}

function formatMoney(value: number): string {
  return value.toLocaleString('zh-CN', { maximumFractionDigits: 0 })
}

function formatArea(value: number): string {
  return value.toFixed(2)
}

export function ItemRow({ moduleKey, item, checked, roomAreaSqm, unitPreference, onToggle }: Props) {
  const [expanded, setExpanded] = useState(false)

  const checkedKey = `${moduleKey}:${item.id}`
  const isPerSqm = item.basis === 'per_sqm'

  const quantity = isPerSqm ? roomAreaSqm : 1
  const totalPrice = Math.round(quantity * item.clientUnitPrice)

  const displayArea = unitPreference === 'sqft' ? roomAreaSqm * SQM_TO_SQFT : roomAreaSqm
  const displayUnitPrice = unitPreference === 'sqft' ? item.clientUnitPrice / SQM_TO_SQFT : item.clientUnitPrice
  const areaUnit = unitPreference === 'sqft' ? '平方尺' : '平方米'

  return (
    <div className="reno-item-row">
      <div className="reno-item-main">
        <input
          type="checkbox"
          className="reno-item-checkbox"
          checked={checked}
          onChange={(e) => {
            onToggle(checkedKey, e.target.checked)
            if (!e.target.checked) setExpanded(false)
          }}
          id={checkedKey}
        />
        <label htmlFor={checkedKey} className="reno-item-name" style={{ cursor: 'pointer' }}>
          {item.name}
        </label>
        <span className="reno-item-unit">{item.unit}</span>
        <button
          type="button"
          className={`reno-item-expand-btn${expanded ? ' expanded' : ''}`}
          disabled={!checked}
          onClick={() => checked && setExpanded((v) => !v)}
          aria-expanded={expanded}
        >
          {expanded ? '收起' : '详情'}
        </button>
      </div>

      {expanded && checked && (
        <>
          <div className="reno-item-detail">
            {isPerSqm ? (
              <>
                <div className="reno-detail-cell">
                  <span>单价（元/{areaUnit}）</span>
                  <strong>{displayUnitPrice.toFixed(2)}</strong>
                </div>
                <div className="reno-detail-cell">
                  <span>面积（{areaUnit}）</span>
                  <strong>{formatArea(displayArea)}</strong>
                </div>
              </>
            ) : (
              <div className="reno-detail-cell">
                <span>固定价格（元）</span>
                <strong>{formatMoney(item.clientUnitPrice)}</strong>
              </div>
            )}
            <div className="reno-detail-cell subtotal">
              <span>小计（元）</span>
              <strong>¥ {formatMoney(totalPrice)}</strong>
            </div>
          </div>
          {item.remark && (
            <p className="reno-item-remark">备注：{item.remark}</p>
          )}
        </>
      )}
    </div>
  )
}
