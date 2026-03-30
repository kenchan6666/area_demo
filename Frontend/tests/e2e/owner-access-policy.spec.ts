import { test, expect } from '@playwright/test'

test.describe('Owner access policy', () => {
  test('forbidden route displays required guidance', async ({ page }) => {
    await page.goto('/portal/owner/forbidden')

    await expect(page.getByRole('heading', { name: /未授權/i })).toBeVisible()
    await expect(page.getByText(/客服|support/i)).toBeVisible()
  })
})
