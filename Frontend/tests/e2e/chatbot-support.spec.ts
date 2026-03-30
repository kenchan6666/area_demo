import { test, expect } from '@playwright/test'

test.describe('Chatbot support fallback', () => {
  test('shows support fallback when chatbot is unavailable', async ({ page }) => {
    await page.goto('/portal/owner')

    const fallback = page.getByTestId('chatbot-outage-message')
    await expect(fallback).toBeVisible()
    await expect(page.getByRole('link', { name: '客服中心' })).toBeVisible()
  })
})
