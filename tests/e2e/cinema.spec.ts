import { test, expect } from '@playwright/test';
import { start, stored, NOW } from './helpers';
import { buildSampleCatalogue } from '../../src/data/sample-provider';
import { tVerdict } from '../../src/core/theatre';
import { setClock } from '../../src/core/util';

const C = buildSampleCatalogue();

test('the price tracker verdict follows your budget', async ({ page }) => {
  setClock(() => new Date(NOW));
  await start(page, '/cinema?view=price');
  const slider = page.getByLabel('Budget per ticket');
  await expect(slider).toBeVisible();
  const kinds = new Set<string>();
  for (const budget of [100, 200, 300, 450, 600]) {
    await slider.fill(String(budget));
    await slider.blur();
    for (const f of C.theatre) {
      const v = tVerdict(f, budget, C.curve);
      kinds.add(v.k);
      await expect(page.locator(`#pr-${f.id} .verdict`)).toContainText(v.t);
    }
  }
  expect(kinds.size, 'the budgets tried cover more than one kind of verdict').toBeGreaterThan(1);
  expect((await stored(page)).budget).toBe(600);
  setClock(null);
});

test('price alerts and seats are remembered; estimates are labelled', async ({ page }) => {
  await start(page, '/cinema?view=price');
  const f = C.theatre[0];
  await page.locator(`#pr-${f.id}`).getByRole('button', { name: /Alert me when it drops to/ }).click();
  await expect(page.locator(`#pr-${f.id}`).getByRole('button', { name: /Alert set at/ })).toBeVisible();
  await page.getByRole('button', { name: '3', exact: true }).click();
  const S = await stored(page);
  expect(S.palert[f.id]).toBeGreaterThan(0);
  expect(S.seats).toBe(3);

  await page.getByRole('tab', { name: 'Now showing' }).click();
  await expect(page.getByText('likely leaves most theatres (estimate)').first()).toBeVisible();
});
