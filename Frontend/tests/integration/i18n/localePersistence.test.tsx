import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { StoreProvider } from '../../../src/app/store'
import { AppRoutes } from '../../../src/routes'
import { SessionPolicyProvider } from '../../../src/services/sessionPolicy'

function renderPortal(initialEntries: string[] = ['/dashboard']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <SessionPolicyProvider>
        <StoreProvider>
          <AppRoutes />
        </StoreProvider>
      </SessionPolicyProvider>
    </MemoryRouter>,
  )
}
describe('locale persistence', () => {
  beforeEach(() => {
    const storage = new Map<string, string>()

    Object.defineProperty(window, 'localStorage', {
      value: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => {
          storage.set(key, value)
        },
        removeItem: (key: string) => {
          storage.delete(key)
        },
        clear: () => {
          storage.clear()
        },
      },
      configurable: true,
    })

    window.localStorage.clear()
  })

  it('persists the selected locale across a simulated reload from the shared top nav', async () => {
    const firstRender = renderPortal(['/dashboard'])

    fireEvent.change(await screen.findByTestId('locale-selector'), { target: { value: 'zh-CN' } })
    expect(window.localStorage.getItem('owner.locale')).toBe('zh-CN')

    firstRender.unmount()
    renderPortal(['/dashboard'])

    expect(await screen.findByTestId('locale-selector')).toHaveValue('zh-CN')
    expect(screen.getByRole('link', { name: '面积计算' })).toBeInTheDocument()
  })
})
