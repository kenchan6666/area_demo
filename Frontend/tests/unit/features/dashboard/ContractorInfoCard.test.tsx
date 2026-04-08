import React from 'react'
import { render, screen } from '@testing-library/react'

import { StoreProvider } from '../../../../src/app/store'
import { ContractorInfoCard } from '../../../../src/features/dashboard/components/ContractorInfoCard'

describe('ContractorInfoCard', () => {
  it('shows verified badge when status is verified', () => {
    render(
      <StoreProvider>
        <ContractorInfoCard
          contractor={{
            name: '宏建工程有限公司',
            brStatus: 'valid',
            profileLink: '/portal/owner/contractor',
          }}
        />
      </StoreProvider>,
    )

    expect(screen.getByText('承包商資訊')).toBeTruthy()
    expect(screen.getByText('已認證')).toBeTruthy()
  })

  it('shows warning for expiring verification', () => {
    render(
      <StoreProvider>
        <ContractorInfoCard
          contractor={{
            name: '宏建工程有限公司',
            brStatus: 'expiring',
            profileLink: '/portal/owner/contractor',
          }}
        />
      </StoreProvider>,
    )

    expect(screen.getByText('BR 即將到期')).toBeTruthy()
    expect(screen.getByText('需要留意')).toBeTruthy()
  })
})
