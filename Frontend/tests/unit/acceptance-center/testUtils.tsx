import { render } from '@testing-library/react'
import type { ReactElement } from 'react'

export function renderAcceptance(ui: ReactElement) {
  return render(ui)
}
