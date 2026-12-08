import { expect, type Page } from '@playwright/test';
import { STORAGE_KEY } from '../../src/core/state';

/** The fixed moment the tests run at: Tuesday 8 Dec 2026, 1:30 pm in India. */
export const NOW = '2026-12-08T13:30:00+05:30';

/** A signed-up user, as the app would store them after onboarding. */
export const PROFILE = {
  stage: 'app', name: 'Madhur', formats: ['movie', 'series', 'podcast', 'book', 'doc', 'youtube'],
  interests: ['marketing', 'psychology', 'business', 'space'], genres: ['thriller', 'scifi', 'comedy', 'crime'],
  music: ['bollywood'], moods: ['relaxed'], langs: ['en', 'hi'], goals: ['gems', 'learn', 'entertainment'],
  subs: ['netflix'],
};

/** Start the app at the fixed moment, optionally already signed up with `profile` (stored only on first load). */
export async function start(page: Page, path = '/', profile: object | null = PROFILE) {
  await page.clock.setFixedTime(new Date(NOW));
  if (profile)
    await page.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, [STORAGE_KEY, JSON.stringify(profile)] as const);
  await page.goto(path);
}

export const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), STORAGE_KEY);

/** Fails if any part of the element is outside the visible screen (i.e. you'd have to scroll to reach it). */
export async function expectOnScreen(page: Page, sel: ReturnType<Page['locator']>) {
  const box = await sel.boundingBox();
  const vp = page.viewportSize()!;
  expect(box, 'element should be visible').not.toBeNull();
  expect(box!.y, 'top edge on screen').toBeGreaterThanOrEqual(0);
  // the bottom tab bar covers the last strip of the screen on phones
  const navH = await page.locator('nav.nav').evaluate((n) => (getComputedStyle(n).position === 'fixed' && n.getBoundingClientRect().top > 100 ? n.getBoundingClientRect().height : 0));
  expect(box!.y + box!.height, 'bottom edge above the tab bar').toBeLessThanOrEqual(vp.height - navH);
}
