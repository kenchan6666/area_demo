import type { ProjectPaymentPlan } from '../types/payments.types'

const now = new Date().toISOString()

export const paymentPlanFixture: ProjectPaymentPlan = {
  id: 'plan-hk-001',
  projectId: 'proj-hk-001',
  name: 'PLAN-40-30-20-10',
  currency: 'HKD',
  totalContractValue: 200000,
  upfrontCapPercent: 40,
  retentionPercent: 10,
  scheduleTemplate: '40-30-20-10',
  status: 'active',
  recurringEligible: true,
  createdAt: now,
  updatedAt: now,
}
