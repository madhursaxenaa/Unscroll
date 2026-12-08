import { test, expect } from '@playwright/test';
import { start, stored } from './helpers';

test('a journey with an event date can be added to My Plans, opened and deleted', async ({ page }) => {
  await start(page, '/journeys/j2');
  await expect(page.getByText('Content Journey')).toBeVisible();
  const stepsInJourney = await page.locator('.li').count();
  await page.getByRole('button', { name: 'Add to My Plans' }).click();
  await page.getByRole('button', { name: 'Open in My Plans' }).click();
  await expect(page).toHaveURL(/\/plans\//);
  await expect(page.getByText(/days to go/)).toBeVisible();
  await expect(page.getByText(`0/${stepsInJourney}`)).toBeVisible();

  // tick one off
  await page.locator('.li button.x').first().click();
  await expect(page.getByText(`1/${stepsInJourney}`)).toBeVisible();

  // delete needs two taps
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect((await stored(page)).plans.some((p: { jid?: string }) => p.jid === 'j2')).toBe(true);
  await page.getByRole('button', { name: 'Tap again to delete' }).click();
  await expect(page).toHaveURL(/\/day\/plans$/);
  expect((await stored(page)).plans.some((p: { jid?: string }) => p.jid === 'j2')).toBe(false);
});

test('creating a plan builds a collection with phases', async ({ page }) => {
  await start(page, '/plans/new');
  await page.getByLabel('Plan name').fill('Preparing for a marketing interview');
  await page.getByLabel('Type').selectOption('interview');
  await page.getByLabel('Target date').fill('2026-12-20');
  await page.getByRole('button', { name: 'Create plan and build collection' }).click();
  await expect(page.getByRole('heading', { name: 'Preparing for a marketing interview' })).toBeVisible();
  await expect(page.getByText('12', { exact: true })).toBeVisible(); // 12 days to go from 8 Dec
  expect(await page.locator('.li').count()).toBeGreaterThan(0);
  expect(await page.locator('p.ph').count()).toBeGreaterThan(0);
  const plan = (await stored(page)).plans.find((p: { name: string }) => p.name === 'Preparing for a marketing interview');
  expect(plan.date).toBe('2026-12-20');
  expect(plan.items.length).toBeGreaterThan(0);
});
