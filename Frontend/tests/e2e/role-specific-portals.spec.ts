import { expect, test } from '@playwright/test'

test.describe('Role-specific portal access flows', () => {
  test('allows contractor assigned_project route and blocks admin governance route', async ({ page }) => {
    await page.goto('/contractor/dashboard?role=contractor&scope=assigned_project')
    await expect(page.getByText('Contractor Portal')).toBeVisible()

    await page.goto('/admin/governance?role=contractor&scope=assigned_project')
    await expect(page.getByTestId('forbidden-page')).toBeVisible()
    await expect(page.getByText(/Access denied by role\/scope policy/i)).toBeVisible()
  })

  test('allows admin governance route with organization scope', async ({ page }) => {
    await page.goto('/admin/governance?role=admin&scope=organization')
    await expect(page.getByText('Admin Portal')).toBeVisible()
  })
})
