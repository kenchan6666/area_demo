import { expect, test } from '@playwright/test'

test.describe('Quick tools row', () => {
  test('shows five quick tools and opens project-bound action panel', async ({ page }) => {
    await page.goto('/dashboard')

    await expect(page.getByRole('button', { name: '平面圖' })).toBeVisible()
    await expect(page.getByRole('button', { name: '預算鎖' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'AI驗收' })).toBeVisible()
    await expect(page.getByRole('button', { name: '合同生成' })).toBeVisible()
    await expect(page.getByRole('button', { name: '證據導出' })).toBeVisible()

    await page.getByRole('button', { name: 'AI驗收' }).click()
    await expect(page.getByText('目前項目: proj-hk-001')).toBeVisible()
  })

  test('keeps quick tools available on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/dashboard')

    await expect(page.getByText('核心工具快捷入口')).toBeVisible()
    await expect(page.getByRole('button', { name: '證據導出' })).toBeVisible()
  })
})
