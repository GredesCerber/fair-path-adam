import { test, expect } from '@playwright/test';

// @todo: Implement real backend interactions once auth endpoints are ready.
test.describe('FairPathAdam onboarding flow', () => {
  test('registration → create room → dice → answer → vote', async ({
    page,
  }) => {
    await page.goto('/');

    await test.step('navigate to registration', async () => {
      await page.click('[data-testid="cta-get-started"]');
      await expect(page).toHaveURL(/auth\/register/);
    });

    await test.step('fill registration form', async () => {
      await page.fill('input[name="email"]', 'player1@example.com');
      await page.fill('input[name="password"]', 'Test123!');
      await page.click('[data-testid="register-submit"]');
    });

    // Placeholder assertions until real API is wired up.
    await expect(page.locator('[data-testid="lobby-screen"]')).toBeVisible();
  });
});
