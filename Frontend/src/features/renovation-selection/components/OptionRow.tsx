import { TierSelector } from './TierSelector'
import { computeAmount, normalizeQuantityByUnit } from '../pricingEngine'
import type { RenovationSelectionItem } from '../types'

type Props = {
  item: RenovationSelectionItem
  onChange: (next: RenovationSelectionItem) => void
}

export function OptionRow({ item, onChange }: Props) {
  const amount = computeAmount(item)
  const requiresManualQuantity = item.unit !== '平方米'
  const quantityInvalid = item.selected && requiresManualQuantity && item.quantity <= 0

  return (
    <div className={`ren-option-row ${item.selected ? 'selected' : ''}`}>
      <div className="ren-option-main">
        <label className="ren-checkbox-wrap">
          <input
            type="checkbox"
            checked={item.selected}
            onChange={(event) => onChange({ ...item, selected: event.target.checked })}
          />
          <span>{item.itemName}</span>
        </label>
        <span className="ren-unit-tag">{item.unit}</span>
      </div>

      <div className="ren-option-pricing">
        <span>单价: {item.unitPrice.toFixed(2)}</span>
        <label>
          数量:
          <input
            type="number"
            min={0}
            step={item.unit === '米' ? 0.1 : 1}
            value={item.quantity}
            disabled={item.unit === '平方米'}
            onChange={(event) => {
              const raw = Number(event.target.value)
              const normalized = normalizeQuantityByUnit(item.unit, raw)
              onChange({ ...item, quantity: normalized })
            }}
          />
        </label>
        <span>金额: {amount.toFixed(2)}</span>
        <span className="ren-module-source">来源: {item.moduleKey}</span>
      </div>

      <div className="ren-option-tier">
        <TierSelector
          value={item.tier}
          disabled={!item.selected}
          onChange={(nextTier) => onChange({ ...item, tier: nextTier })}
        />
      </div>

      {quantityInvalid ? <p className="ren-row-error">勾选后请填写大于 0 的数量</p> : null}
    </div>
  )
}
