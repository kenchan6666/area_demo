import type { RoomRenovationModule } from '../../../types/domain'
import { RoomModuleSection } from './RoomModuleSection'

type Props = {
  module: RoomRenovationModule
  checkedItems: Record<string, boolean>
  unitPreference: 'sqm' | 'sqft'
  onToggle: (key: string, checked: boolean) => void
}

export function FixedModuleSection({ module, checkedItems, unitPreference, onToggle }: Props) {
  return (
    <RoomModuleSection
      module={module}
      checkedItems={checkedItems}
      unitPreference={unitPreference}
      onToggle={onToggle}
    />
  )
}
