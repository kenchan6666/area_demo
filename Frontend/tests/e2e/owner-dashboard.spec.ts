import { expect, test } from '@playwright/test'

test.describe('Owner dashboard critical journey', () => {
  test('renders owner dashboard and quick tools on desktop', async ({ page }) => {
    await page.goto('/dashboard')

    await expect(page.getByText('Owner Menu')).toBeVisible()
    await expect(page.getByText('Budget Protection')).toBeVisible()
    await expect(page.getByText('Gantt Progress Snapshot')).toBeVisible()
    await expect(page.getByRole('button', { name: 'AI Acceptance' })).toBeVisible()
  })

  test('supports mobile baseline viewport 375x812', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/dashboard')

    await expect(page.getByText('ActionPro-P Hong Kong Portal')).toBeVisible()
    await expect(page.getByText('Quick Tools')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Export Evidence' })).toBeVisible()
  })
})
