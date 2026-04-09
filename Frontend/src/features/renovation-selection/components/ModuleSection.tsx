import { OptionRow } from './OptionRow'
import type { RenovationSelectionItem } from '../types'

type Props = {
  title: string
  items: RenovationSelectionItem[]
  onChangeItem: (itemId: string, next: RenovationSelectionItem) => void
}

export function ModuleSection({ title, items, onChangeItem }: Props) {
  if (!items.length) {
    return null
  }

  return (
    <article className="portal-card ren-module-card">
      <header className="ren-module-header">
        <h3>{title}</h3>
        <span>{items.length} 项</span>
      </header>
      <div className="ren-module-body">
        {items.map((item) => (
          <OptionRow
            key={item.id}
            item={item}
            onChange={(next) => onChangeItem(item.id, next)}
          />
        ))}
      </div>
    </article>
  )
}
