import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { EvidenceExportPanel } from '../../../../src/features/payments/components/EvidenceExportPanel'
import { MilestoneScheduleTable } from '../../../../src/features/payments/components/MilestoneScheduleTable'
import { PaymentMethodDrawer } from '../../../../src/features/payments/components/PaymentMethodDrawer'
import { ReleaseApprovalPanel } from '../../../../src/features/payments/components/ReleaseApprovalPanel'

const mockedUseUiStore = vi.fn()

vi.mock('../../../../src/app/store', () => ({
  useUiStore: () => mockedUseUiStore(),
}))

describe('payments workflow localization', () => {
  it('renders zh-HK workflow headings and actions for payment surfaces', () => {
    mockedUseUiStore.mockReturnValue({
      runtimeState: {
        roleType: 'owner',
        scopeType: 'assigned_project',
        riskState: 'normal',
        verificationState: 'verified',
        viewportMode: 'desktop',
        locale: 'zh-HK',
        activeProjectId: 'proj-hk-001',
        chatbotStatus: 'healthy',
      },
    })

    const onExport = vi.fn()

    render(
      <>
        <PaymentMethodDrawer />
        <EvidenceExportPanel onExport={onExport} />
        <MilestoneScheduleTable
          milestones={[
            {
              id: 'ms-001',
              paymentPlanId: 'plan-hk-001',
              stageCode: 'demolition',
              stageLabel: 'Demolition',
              sequence: 1,
              expectedDate: '2026-04-15',
              percentOfTotal: 40,
              amount: 80000,
              acceptanceStatus: 'accepted',
              releaseStatus: 'scheduled',
              requiresHomeownerApproval: true,
              isRetentionMilestone: false,
              hasOpenMajorDefect: false,
              riskLevel: 'low',
              riskReasonCodes: [],
              disputeOpen: false,
            },
          ]}
        />
        <ReleaseApprovalPanel
          releaseCheck={{
            acceptanceApproved: true,
            majorDefectsOpen: false,
            disputeOpen: false,
            homeownerApprovalRequired: false,
            overrideEligible: false,
            canProceed: true,
            reasons: [],
          }}
        />
      </>,
    )

    expect(screen.getByRole('heading', { name: '支付方式' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: '證據導出' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: '放款批准' })).toBeTruthy()
    expect(screen.getByText('信用卡')).toBeTruthy()
    expect(screen.getByText('拆卸工程')).toBeTruthy()
    expect(screen.getByText('已安排')).toBeTruthy()
    expect(screen.getByText('可否繼續: 可以')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: '導出 CSV' }))
    expect(onExport).toHaveBeenCalledWith('csv')
  })
})
