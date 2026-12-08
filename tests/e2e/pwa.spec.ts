import { test, expect } from '@playwright/test';
import { start } from './helpers';

test.use({ serviceWorkers: 'allow' });

test('the app is installable and opens offline', async ({ page, context }) => {
  const res = await page.request.get('/manifest.webmanifest');
  const m = await res.json();
  expect(m.display).toBe('standalone');
  expect(m.icons.some((i: { sizes: string }) => i.sizes === '512x512')).toBe(true);

  await start(page, '/');
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // now the service worker saves the built files
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();

  await context.setOffline(true);
  await page.goto('/pick');
  await expect(page.locator('article.pick h2')).toBeVisible();
  await page.goto('/journeys/j2');
  await expect(page.getByText('Content Journey')).toBeVisible();
  await context.setOffline(false);
});
