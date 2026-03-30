import { expect, test } from '@playwright/test'

test.describe('Owner dashboard critical journey', () => {
  test('renders owner dashboard and quick tools on desktop', async ({ page }) => {
    await page.goto('/dashboard')

    await expect(page.getByText('Owner Menu')).toBeVisible()
    await expect(page.getByText('Budget Protection')).toBeVisible()
    await expect(page.getByText('Gantt Progress Snapshot')).toBeVisible()
    await expect(page.getByRole('button', { name: 'AI驗收' })).toBeVisible()

    // SC-001: Reach primary destinations from dashboard within 2 interactions.
    await page.getByRole('link', { name: '進度跟蹤' }).click()
    await expect(page).toHaveURL(/\/progress$/)

    await page.goto('/dashboard')
    await page.getByRole('link', { name: '合同管理' }).click()
    await expect(page).toHaveURL(/\/contracts$/)
  })

  test('supports mobile baseline viewport 375x812', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/dashboard')

    await expect(page.getByText('ActionPro-P Hong Kong Portal')).toBeVisible()
    await expect(page.getByText('核心工具快捷入口')).toBeVisible()
    await expect(page.getByRole('button', { name: '證據導出' })).toBeVisible()
  })
})
