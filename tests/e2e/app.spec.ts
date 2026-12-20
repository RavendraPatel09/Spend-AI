import { expect, test } from '@playwright/test';

test.describe('Public pages & responsiveness (TC-RESP-01)', () => {
  test('landing page loads cleanly with no horizontal overflow', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Know where every dollar goes/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Create free account/i })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });

  test('login page renders email, password, and Google sign-in button', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByLabel(/Email address/i)).toBeVisible();
    await expect(page.getByLabel(/Password/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Continue with Google/i })).toBeVisible();
  });
});
