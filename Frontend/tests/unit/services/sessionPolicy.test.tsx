import React from 'react'
import { act, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { SessionPolicyProvider, useSessionPolicy } from '../../../src/services/sessionPolicy'

function SessionPolicyProbe() {
  const policy = useSessionPolicy()

  return (
    <div>
      <div data-testid="idle-timeout">{policy.idleTimeoutMinutes}</div>
      <div data-testid="session-expired">{String(policy.isSessionExpired)}</div>
      <button type="button" onClick={policy.expireSession}>
        expire
      </button>
      <button type="button" onClick={policy.refreshActivity}>
        refresh
      </button>
    </div>
  )
}

describe('sessionPolicy', () => {
  it('exposes a fixed 30-minute timeout policy', () => {
    render(
      <SessionPolicyProvider>
        <SessionPolicyProbe />
      </SessionPolicyProvider>,
    )

    expect(screen.getByTestId('idle-timeout')).toHaveTextContent('30')
    expect(screen.getByTestId('session-expired')).toHaveTextContent('false')
  })

  it('expires session after configured idle timeout', () => {
    vi.useFakeTimers()

    render(
      <SessionPolicyProvider>
        <SessionPolicyProbe />
      </SessionPolicyProvider>,
    )

    act(() => {
      vi.advanceTimersByTime(30 * 60 * 1000)
    })

    expect(screen.getByTestId('session-expired')).toHaveTextContent('true')
    vi.useRealTimers()
  })

  it('refreshes and clears expired state after timeout', () => {
    vi.useFakeTimers()

    render(
      <SessionPolicyProvider>
        <SessionPolicyProbe />
      </SessionPolicyProvider>,
    )

    act(() => {
      vi.advanceTimersByTime(30 * 60 * 1000)
    })

    expect(screen.getByTestId('session-expired')).toHaveTextContent('true')

    act(() => {
      screen.getByText('refresh').click()
    })

    expect(screen.getByTestId('session-expired')).toHaveTextContent('false')
    vi.useRealTimers()
  })
})
