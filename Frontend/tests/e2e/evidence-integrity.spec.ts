import { expect, test } from '@playwright/test'

test.describe('Evidence integrity and compliance journey', () => {
  test('renders evidence page with admissibility banner and export CTA (FR-038, FR-042)', async ({
    page,
  }) => {
    await page.goto('/evidence')

    await expect(page.getByTestId('evidence-page')).toBeVisible()
    await expect(page.getByTestId('admissibility-banner').first()).toBeVisible()
    await expect(page.getByTestId('export-cta').first()).toBeVisible()
  })

  test('reveals tamper-proof metadata panel on badge interaction and shows retention label (FR-021, FR-042)', async ({
    page,
  }) => {
    await page.goto('/evidence')

    const badge = page.getByTestId('tamper-proof-badge-trigger').first()
    await expect(badge).toBeVisible()
    await badge.click()

    await expect(page.getByTestId('evidence-metadata-panel').first()).toBeVisible()
    await expect(page.getByTestId('integrity-hash').first()).toBeVisible()
    await expect(page.getByTestId('authoritative-timestamp').first()).toBeVisible()
    await expect(page.getByTestId('retention-label').first()).toBeVisible()
  })
})
