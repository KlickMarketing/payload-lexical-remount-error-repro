import { test, expect, Page } from '@playwright/test'
import { login } from '../helpers/login'
import { seedTestUser, cleanupTestUser, testUser } from '../helpers/seedUser'

test.describe('Lexical field keeps its server validation error when it mounts again', () => {
  let page: Page

  test.beforeAll(async ({ browser }) => {
    await seedTestUser()

    const context = await browser.newContext()
    page = await context.newPage()

    await login({ page, user: testUser })
  })

  test.afterAll(async () => {
    await cleanupTestUser()
  })

  test('title and body both keep "required" after Other → Content', async () => {
    await page.goto('http://localhost:3000/admin/collections/posts/create')

    const title = page.locator('.field-type.text:has(#field-title)')
    const body = page.locator('.field-type.rich-text-lexical')
    const tab = (label: string) => page.locator('.tabs-field__tab-button', { hasText: label })

    await expect(page.locator('#field-title')).toBeVisible()
    await expect(body).toBeVisible()

    // Save with both required fields empty: the server answers 400 and flags both.
    await page.click('#action-save')
    await expect(title).toHaveClass(/(^|\s)error(\s|$)/)
    await expect(body).toHaveClass(/(^|\s)error(\s|$)/)

    // Unmount and mount the first tab's fields again.
    await tab('Other').click()
    await expect(page.locator('#field-note')).toBeVisible()
    await tab('Content').click()
    await expect(body).toBeVisible()

    // useField runs the field's validator in a throttled effect after mount.
    await page.waitForTimeout(1500)

    await expect(title).toHaveClass(/(^|\s)error(\s|$)/)
    await expect(body).toHaveClass(/(^|\s)error(\s|$)/)
  })
})
