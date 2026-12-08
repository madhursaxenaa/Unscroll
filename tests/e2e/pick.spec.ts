import { test, expect } from '@playwright/test';
import { start, stored, expectOnScreen, PROFILE } from './helpers';

const card = (page: import('@playwright/test').Page) => page.locator('article.pick');
const title = (page: import('@playwright/test').Page) => card(page).locator('h2');

test('Pick shows one title, with a reason, and all its main buttons fit without scrolling', async ({ page }) => {
  await start(page, '/pick');
  await expect(title(page)).toBeVisible();
  await expect(card(page).locator('.why')).toContainText('Why this:');
  for (const name of [/Where to watch/, 'Not this — show me another', 'Seen it', 'Save for later'])
    await expectOnScreen(page, card(page).getByRole(typeof name === 'string' ? 'button' : 'link', { name }));
  // same check for the other modes
  for (const mode of ['Listen', 'Read']) {
    await page.getByRole('tab', { name: mode }).click();
    await expect(title(page)).toBeVisible();
    await expectOnScreen(page, card(page).getByRole('button', { name: 'Not this — show me another' }));
    await expectOnScreen(page, card(page).getByRole('button', { name: 'Seen it' }));
  }
});

test('"Not this" shows a different title each time, remembers what was passed, and runs out honestly', async ({ page }) => {
  test.setTimeout(90_000);
  await start(page, '/pick');
  await expect(title(page)).toBeVisible();
  const seen: string[] = [];
  for (let i = 0; i < 300; i++) {
    if (!(await card(page).count())) break;
    const t = (await title(page).textContent())!;
    expect(seen, 'never repeats a passed pick').not.toContain(t);
    seen.push(t);
    await page.getByRole('button', { name: 'Not this — show me another' }).click();
  }
  // the shortlist keeps refilling with the next-best titles until nothing that fits is left
  expect(seen.length).toBeGreaterThan(15);
  await expect(page.getByText("That's every pick that fits right now")).toBeVisible();
  const S = await stored(page);
  expect(S.pick.skip.length).toBe(seen.length);
  await page.getByRole('button', { name: 'Start again' }).click();
  await expect(title(page)).toBeVisible();
});

test('"Seen it" marks the title done and moves on', async ({ page }) => {
  await start(page, '/pick');
  const first = (await title(page).textContent())!;
  await page.getByRole('button', { name: 'Seen it' }).click();
  await expect(page.getByText("Marked as seen — here's another")).toBeVisible();
  await expect(title(page)).not.toHaveText(first);
  const S = await stored(page);
  const id = Object.keys(S.fb).find((k) => S.fb[k] === 'done')!;
  expect(S.done).toContain(id);
});

test('Pick never shows a film or series that is only on an app you do not have', async ({ page }) => {
  await start(page, '/pick', { ...PROFILE, formats: ['movie', 'series', 'doc'], subs: ['netflix'] });
  await expect(title(page)).toBeVisible();
  let checked = 0;
  for (let i = 0; i < 15 && (await card(page).count()); i++, checked++) {
    await expect(card(page)).not.toContainText('not on your apps');
    await page.getByRole('button', { name: 'Not this — show me another' }).click();
  }
  expect(checked).toBeGreaterThan(3);
});

test('changing your apps changes what Pick can show', async ({ page }) => {
  await start(page, '/pick', { ...PROFILE, formats: ['movie', 'series', 'doc'], subs: ['netflix'] });
  await expect(title(page)).toBeVisible();
  const withNetflix = new Set<string>();
  for (let i = 0; i < 15 && (await card(page).count()); i++) {
    withNetflix.add((await title(page).textContent())!);
    if (await card(page).getByText('✓ on an app you have').count()) await expect(card(page).locator('.plat')).toHaveText('Netflix');
    await page.getByRole('button', { name: 'Not this — show me another' }).click();
  }
  // switch from Netflix to "None of these": nothing tied to a paid app may appear
  await page.getByRole('button', { name: 'None of these' }).click();
  const again = page.getByRole('button', { name: 'Start again' });
  if (await again.isVisible()) await again.click();
  await expect(title(page)).toBeVisible();
  const withNone = new Set<string>();
  for (let i = 0; i < 15 && (await card(page).count()); i++) {
    await expect(card(page).getByText('✓ on an app you have')).toHaveCount(0);
    await expect(card(page)).not.toContainText('not on your apps');
    withNone.add((await title(page).textContent())!);
    await page.getByRole('button', { name: 'Not this — show me another' }).click();
  }
  expect([...withNone]).not.toEqual([...withNetflix]);
});
