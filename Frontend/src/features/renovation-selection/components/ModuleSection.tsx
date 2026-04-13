import { resolveMessage } from '../../../i18n/messages'
import type { SupportedLocale } from '../../../types/domain'
import type { RenovationSelectionItem } from '../types'
import { OptionRow } from './OptionRow'

type Props = {
  title: string
  items: RenovationSelectionItem[]
  locale: SupportedLocale
  onChangeItem: (itemId: string, next: RenovationSelectionItem) => void
}

export function ModuleSection({ title, items, locale, onChangeItem }: Props) {
  if (!items.length) {
    return null
  }

  return (
    <article className="portal-card ren-module-card">
      <header className="ren-module-header">
        <h3>{title}</h3>
        <span>{items.length} {resolveMessage('renSelItemCount', locale, 'ui')}</span>
      </header>
      <div className="ren-module-body">
        {items.map((item) => (
          <OptionRow
            key={item.id}
            item={item}
            locale={locale}
            onChange={(next) => onChangeItem(item.id, next)}
          />
        ))}
      </div>
    </article>
  )
}
