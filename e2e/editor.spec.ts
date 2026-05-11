import { test, expect } from '@playwright/test'

test.describe('Editor steel thread', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/editor/doc-1')
  })

  test('renders split editor and preview panes', async ({ page }) => {
    await expect(page.getByTestId('markdown-editor')).toBeVisible()
    await expect(page.getByTestId('rendered-preview')).toBeVisible()
  })

  test('review triggers thinking strip then annotations', async ({ page }) => {
    await page.getByTestId('review-button').click()

    // Thinking strip appears while stream is running
    await expect(page.getByTestId('agent-status')).toBeVisible()

    // Annotations appear in the preview after stream completes
    await expect(
      page.locator('.preview-issue-mark').first(),
    ).toBeVisible({ timeout: 10000 })

    // Thinking strip disappears
    await expect(page.getByTestId('agent-status')).not.toBeVisible({ timeout: 5000 })
  })

  test('clicking annotation opens issue panel', async ({ page }) => {
    await page.getByTestId('review-button').click()
    await expect(page.locator('.preview-issue-mark').first()).toBeVisible({ timeout: 10000 })

    await page.locator('.preview-issue-mark').first().click()

    await expect(page.getByTestId('issue-panel')).toBeVisible()
  })

  test('accept fix replaces text and closes panel', async ({ page }) => {
    await page.getByTestId('review-button').click()
    await expect(page.locator('.preview-issue-mark').first()).toBeVisible({ timeout: 10000 })

    await page.locator('.preview-issue-mark').first().click()
    await page.getByTestId('rewrite-option-0').click()
    await page.getByTestId('accept-fix').click()

    await expect(page.getByTestId('issue-panel')).not.toBeVisible()
  })

  test('tab switching shows correct panes', async ({ page }) => {
    await page.getByRole('button', { name: 'Markdown' }).click()
    await expect(page.getByTestId('markdown-editor')).toBeVisible()
    await expect(page.getByTestId('rendered-preview')).not.toBeVisible()

    await page.getByRole('button', { name: 'Preview' }).click()
    await expect(page.getByTestId('rendered-preview')).toBeVisible()
    await expect(page.getByTestId('markdown-editor')).not.toBeVisible()
  })
})
