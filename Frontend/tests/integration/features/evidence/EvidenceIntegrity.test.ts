import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import {
  EVIDENCE_FIXTURES,
  selectEvidenceViewModel,
} from '../../../../src/features/evidence/evidenceModel'
import { TamperProofBadge } from '../../../../src/features/evidence/components/TamperProofBadge'
import {
  resolveRecordProtection,
  isEvidenceSealed,
  isToolStateSealed,
} from '../../../../src/features/evidence/protectedRecordGuards'
import type { ToolStateRecord } from '../../../../src/types/domain'

describe('Evidence integrity contracts', () => {
  describe('FR-021: tamper-proof badge display', () => {
    it('renders tamper-proof badge for an artifact with valid hash and timestamp', () => {
      const artifact = EVIDENCE_FIXTURES[0] // contract — has integrityHash + timestamp
      const vm = selectEvidenceViewModel(artifact)
      render(React.createElement(TamperProofBadge, { viewModel: vm }))
      expect(screen.getByTestId('tamper-proof-badge')).toBeInTheDocument()
      expect(screen.getByText('✓ Tamper-Proof')).toBeInTheDocument()
    })

    it('expands metadata panel when badge trigger is clicked', async () => {
      const artifact = EVIDENCE_FIXTURES[0]
      const vm = selectEvidenceViewModel(artifact)
      render(React.createElement(TamperProofBadge, { viewModel: vm }))

      const trigger = screen.getByTestId('tamper-proof-badge-trigger')
      fireEvent.click(trigger)

      expect(screen.getByTestId('evidence-metadata-panel')).toBeInTheDocument()
      expect(screen.getByTestId('integrity-hash')).toBeInTheDocument()
      expect(screen.getByTestId('authoritative-timestamp')).toBeInTheDocument()
      expect(screen.getByTestId('admissibility-state')).toBeInTheDocument()
    })
  })

  describe('FR-033: sealed-record protection', () => {
    it('blocks edit and delete for sealed evidence artifact', () => {
      const artifact = EVIDENCE_FIXTURES[0] // contract — exportStatus: available, has hash
      const protection = resolveRecordProtection(artifact)
      expect(protection.canEdit).toBe(false)
      expect(protection.canDelete).toBe(false)
      expect(protection.sealReason).not.toBeNull()
    })

    it('allows edit and delete for a failed/unsealed artifact', () => {
      const unsealed = { ...EVIDENCE_FIXTURES[0], exportStatus: 'failed' as const }
      const protection = resolveRecordProtection(unsealed)
      expect(protection.canEdit).toBe(true)
      expect(protection.canDelete).toBe(true)
      expect(protection.sealReason).toBeNull()
    })

    it('identifies locked and completed tool records as sealed', () => {
      const lockedRecord: ToolStateRecord = {
        id: 'rec-001',
        projectId: 'proj-001',
        toolType: 'budget',
        status: 'locked',
        lockReason: 'Budget lock enabled for owner approval',
        lastUpdatedByRole: 'owner',
        updatedAt: '2026-01-15T09:00:00+08:00',
      }
      expect(isToolStateSealed(lockedRecord)).toBe(true)
    })

    it('identifies an active tool record as not sealed', () => {
      const activeRecord: ToolStateRecord = {
        id: 'rec-002',
        projectId: 'proj-001',
        toolType: 'gantt',
        status: 'active',
        lastUpdatedByRole: 'contractor',
        updatedAt: '2026-02-20T10:00:00+08:00',
      }
      expect(isToolStateSealed(activeRecord)).toBe(false)
    })

    it('isEvidenceSealed returns false for failed artifact', () => {
      const failed = { ...EVIDENCE_FIXTURES[0], exportStatus: 'failed' as const }
      expect(isEvidenceSealed(failed)).toBe(false)
    })
  })
})
