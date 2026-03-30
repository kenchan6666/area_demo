import { QuickToolsBar } from '../features/dashboard/components/QuickToolsBar'
import type { QuickToolFixture } from '../features/dashboard/ownerFixtures'

type QuickToolsRailProps = {
  isBudgetLocked: boolean
  tools?: QuickToolFixture[]
}

export function QuickToolsRail({ isBudgetLocked, tools }: QuickToolsRailProps) {
  return <QuickToolsBar isBudgetLocked={isBudgetLocked} tools={tools} />
}
