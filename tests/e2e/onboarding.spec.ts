import { test, expect } from '@playwright/test';
import { start, stored } from './helpers';

test('a new user signs up, onboards and lands on a personal homepage', async ({ page }) => {
  await start(page, '/', null);
  await expect(page.getByText('Your Life. Curated.').first()).toBeVisible();
  await page.getByRole('button', { name: 'Get started' }).click();
  await page.getByLabel('What should we call you?').fill('Madhur');
  await page.getByRole('button', { name: 'Continue' }).click();

  // 1. formats
  await expect(page.getByRole('heading', { name: 'What do you love consuming?' })).toBeVisible();
  for (const f of ['Movies', 'TV & Series', 'Podcasts']) await page.getByRole('button', { name: f, exact: true }).click();
  await expect(page.getByRole('button', { name: 'Movies', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Continue' }).click();
  // 2. interests
  await page.getByRole('button', { name: 'Marketing', exact: true }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  // 3. movies & series: apps
  await expect(page.getByRole('heading', { name: 'Movies and series' })).toBeVisible();
  await page.getByRole('button', { name: 'Netflix', exact: true }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  // 4–10: skip the rest, then finish
  for (let i = 4; i <= 9; i++) await page.getByRole('button', { name: 'Skip' }).click();
  await page.getByRole('button', { name: 'Finish' }).click();

  await expect(page.getByRole('heading', { name: 'Your world, curated.' })).toBeVisible();
  await page.getByRole('button', { name: 'Show me my homepage' }).click();
  await expect(page.getByRole('heading', { name: /Good afternoon,\s*Madhur/ })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();

  const S = await stored(page);
  expect(S.stage).toBe('app');
  expect(S.formats).toEqual(['movie', 'series', 'podcast']);
  expect(S.interests).toContain('marketing');
  expect(S.subs).toEqual(['netflix']);

  // returning users skip the welcome screens
  await page.reload();
  await expect(page.getByRole('heading', { name: /Good afternoon,\s*Madhur/ })).toBeVisible();
});

test('the sign-up form needs a name', async ({ page }) => {
  await start(page, '/', null);
  await page.getByRole('button', { name: 'Get started' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
});
