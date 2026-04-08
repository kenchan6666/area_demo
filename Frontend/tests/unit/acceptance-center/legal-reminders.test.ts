import { createElement } from 'react'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { StoreProvider } from '../../../src/app/store'
import { LegalReminderBanner } from '../../../src/features/acceptance-center/components/LegalReminderBanner'

describe('legal reminder copy', () => {
  it('shows mandatory risk reminder lines', () => {
    render(createElement(StoreProvider, null, createElement(LegalReminderBanner)))

    expect(screen.getByText(/重大缺陷未處理前/i)).toBeInTheDocument()
    expect(screen.getByText(/保留金/i)).toBeInTheDocument()
  })
})
