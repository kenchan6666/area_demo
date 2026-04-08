import React from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'

import { StoreProvider, useUiStore } from '../../../src/app/store'

function LocaleSwitchProbe() {
  const { runtimeState, setLocale } = useUiStore()

  return React.createElement(
    'section',
    null,
    React.createElement('p', { 'data-testid': 'active-locale' }, runtimeState.locale),
    React.createElement('button', { type: 'button', onClick: () => setLocale('en') }, 'EN'),
    React.createElement('button', { type: 'button', onClick: () => setLocale('zh-CN') }, '简'),
    React.createElement('button', { type: 'button', onClick: () => setLocale('zh-HK') }, '繁'),
  )
}

describe('locale switch performance budget', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('switches between supported locales within the local responsiveness budget', () => {
    render(
      React.createElement(
        StoreProvider,
        null,
        React.createElement(LocaleSwitchProbe),
      ),
    )

    const start = performance.now()
    fireEvent.click(screen.getByRole('button', { name: 'EN' }))
    fireEvent.click(screen.getByRole('button', { name: '简' }))
    fireEvent.click(screen.getByRole('button', { name: '繁' }))
    const durationMs = performance.now() - start

    expect(screen.getByTestId('active-locale').textContent).toBe('zh-HK')
    expect(durationMs).toBeLessThan(500)
  })
})
