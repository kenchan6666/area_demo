import { resolveMessage } from '../../../i18n/messages'
import type { SupportedLocale } from '../../../types/domain'
import { resolveRenItemName, resolveRenUnit } from '../catalogI18n'
import { computeAmount, normalizeQuantityByUnit } from '../pricingEngine'
import type { RenovationSelectionItem } from '../types'
import { TierSelector } from './TierSelector'

type Props = {
  item: RenovationSelectionItem
  locale: SupportedLocale
  onChange: (next: RenovationSelectionItem) => void
}

export function OptionRow({ item, locale, onChange }: Props) {
  const amount = computeAmount(item)
  const requiresManualQuantity = item.unit !== '平方米'
  const quantityInvalid = item.selected && requiresManualQuantity && item.quantity <= 0
  const displayUnit = resolveRenUnit(item.unit, locale)

  return (
    <div className={`ren-option-row ${item.selected ? 'selected' : ''}`}>
      {/* 勾選 + 名稱 */}
      <label className="ren-checkbox-wrap">
        <input
          type="checkbox"
          checked={item.selected}
          onChange={(e) => onChange({ ...item, selected: e.target.checked })}
        />
        <span className="ren-item-name">{resolveRenItemName(item.id, locale)}</span>
      </label>

      {/* 單位 */}
      <span className="ren-unit-tag">{displayUnit}</span>

      {/* 定價區 */}
      <div className="ren-option-pricing">
        <span className="ren-price-field">
          <span className="ren-price-label">{resolveMessage('renSelLabelUnitPrice', locale, 'ui')}</span>
          <span className="ren-price-value">{item.unitPrice.toFixed(0)}</span>
        </span>

        <label className="ren-price-field">
          <span className="ren-price-label">{resolveMessage('renSelLabelQuantity', locale, 'ui')}</span>
          <input
            type="number"
            min={0}
            step={item.unit === '米' ? 0.1 : 1}
            value={item.quantity || ''}
            placeholder={quantityInvalid ? resolveMessage('renSelFillIn', locale, 'ui') : '0'}
            className={quantityInvalid ? 'ren-qty-error' : ''}
            disabled={item.unit === '平方米'}
            onChange={(e) => {
              const raw = Number(e.target.value)
              onChange({ ...item, quantity: normalizeQuantityByUnit(item.unit, raw) })
            }}
          />
        </label>

        <span className="ren-price-field">
          <span className="ren-price-label">{resolveMessage('renSelLabelSubtotal', locale, 'ui')}</span>
          <span className="ren-price-value is-total">{amount.toFixed(0)}</span>
        </span>
      </div>

      {/* 档位 */}
      <TierSelector
        value={item.tier}
        disabled={!item.selected}
        locale={locale}
        onChange={(nextTier) => onChange({ ...item, tier: nextTier })}
      />
    </div>
  )
}
