import { test, expect } from '@playwright/test';
import { start } from './helpers';

const count = (page: import('@playwright/test').Page) => page.getByText(/^\d+ results?$/);
const n = async (page: import('@playwright/test').Page) => parseInt((await count(page).textContent())!, 10);

test('search, category, filters and clear', async ({ page }) => {
  await start(page, '/explore');
  await expect(count(page)).toBeVisible();
  const all = await n(page);

  await page.getByLabel('Search catalogue').fill('interstellar');
  await expect(page.getByRole('button', { name: 'Interstellar', exact: true })).toBeVisible();
  expect(await n(page)).toBeLessThan(all);
  await page.getByLabel('Search catalogue').fill('');

  await page.getByRole('group', { name: 'Category' }).getByRole('button', { name: 'Movies' }).click();
  const movies = await n(page);
  expect(movies).toBeLessThan(all);
  await page.getByLabel('Language').selectOption('hi');
  const hindi = await n(page);
  expect(hindi).toBeGreaterThan(0);
  expect(hindi).toBeLessThan(movies);
  await page.getByLabel('Sort').selectOption('rated');
  // highest rated first: ratings shown on the tiles never go up
  const ratings = (await page.locator('.grid .tile .ts').allTextContents()).map((t) => parseFloat(t.match(/IMDb ([\d.]+)/)?.[1] || '0'));
  expect(ratings).toEqual([...ratings].sort((a, b) => b - a));

  await page.getByLabel('Search catalogue').fill('zzzz no such title');
  await expect(page.getByText('Nothing matches yet')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  expect(await n(page)).toBe(movies);
});

test('music collections filter the music list', async ({ page }) => {
  await start(page, '/explore');
  await page.getByRole('group', { name: 'Category' }).getByRole('button', { name: 'Music' }).click();
  const music = await n(page);
  await page.getByRole('button', { name: 'Late Night Drive' }).click();
  const drive = await n(page);
  expect(drive).toBeGreaterThan(0);
  expect(drive).toBeLessThan(music);
});
