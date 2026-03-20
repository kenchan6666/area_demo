import { expect, test } from '@playwright/test'

test.describe('Mobile H5 experience', () => {
  test('keeps owner journey usable at 375x812', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/dashboard?viewport=mobile')

    await expect(page.getByTestId('mobile-portal-shell')).toBeVisible()
    await expect(page.getByTestId('mobile-tab-nav')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Open Chat Assistant' })).toBeVisible()
  })

  test('keeps budget and progress detail views readable on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })

    await page.goto('/budget?viewport=mobile')
    await expect(page.getByTestId('budget-scroll-region')).toBeVisible()

    await page.goto('/progress?viewport=mobile')
    await expect(page.getByTestId('progress-mobile-timeline')).toBeVisible()
  })

  test('preserves contractor navigation on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/contractor/dashboard?role=contractor&scope=assigned_project&viewport=mobile')

    await expect(page.getByTestId('contractor-portal-page')).toBeVisible()
    await expect(page.getByTestId('mobile-tab-nav')).toBeVisible()
  })
})