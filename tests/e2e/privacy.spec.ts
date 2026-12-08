import { test, expect } from '@playwright/test';
import { start, stored } from './helpers';

test('you can download your data, and delete everything', async ({ page }) => {
  await start(page, '/privacy');
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download my data (JSON file)' }).click();
  const file = await dl;
  expect(file.suggestedFilename()).toBe('unscroll-data.json');
  const data = JSON.parse(await file.createReadStream().then((r) => r.toArray()).then((c) => Buffer.concat(c).toString()));
  expect(data.name).toBe('Madhur');
  expect(data.v).toBe(1);

  await page.getByRole('button', { name: 'Delete account and all data' }).click();
  expect((await stored(page)).name).toBe('Madhur'); // first tap only asks
  await page.getByRole('button', { name: 'Tap again to permanently delete everything' }).click();
  await expect(page.getByRole('button', { name: 'Get started' })).toBeVisible();
  const S = await stored(page);
  expect(S?.name || '').toBe('');
});

test('importing data restores a profile', async ({ page }) => {
  await start(page, '/privacy');
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download my data (JSON file)' }).click();
  const exported = JSON.parse(await (await dl).createReadStream().then((r) => r.toArray()).then((c) => Buffer.concat(c).toString()));
  exported.name = 'Imported';
  await page.getByRole('button', { name: 'Import my data' }).click();
  await page.getByLabel('Paste the JSON').fill('{"not":"ours"}');
  await page.getByRole('button', { name: 'Import pasted data' }).click();
  await expect(page.getByText("That doesn't look like Unscroll data.")).toBeVisible();
  await page.getByLabel('Paste the JSON').fill(JSON.stringify(exported));
  await page.getByRole('button', { name: 'Import pasted data' }).click();
  await expect(page.getByRole('heading', { name: /Imported/ })).toBeVisible();
  expect((await stored(page)).name).toBe('Imported');
});
