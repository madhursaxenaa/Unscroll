// Draws the app icon (the prototype's gradient "u" tile) and renders the PNG sizes.
// Run: node scripts/make-icons.mjs   (uses the preinstalled Playwright Chromium)
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const out = new URL('../public/icons/', import.meta.url);
// The "u" is drawn as a stroke so it doesn't depend on a font being installed.
const u = (scale = 1) => `<g transform="translate(256 262) scale(${scale}) translate(-256 -262)">
  <path d="M176 170v104a80 80 0 0 0 160 0V170M336 274v80" fill="none" stroke="#fff" stroke-width="56" stroke-linecap="round" stroke-linejoin="round"/></g>`;
const grad = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8B5CF6"/><stop offset="1" stop-color="#EC4899"/></linearGradient></defs>`;
const rounded = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${grad}<rect width="512" height="512" rx="150" fill="url(#g)"/>${u()}</svg>`;
// Maskable: full-bleed background, letter kept inside the central safe zone.
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${grad}<rect width="512" height="512" fill="url(#g)"/>${u(0.8)}</svg>`;
writeFileSync(new URL('icon.svg', out), rounded);

const browser = await chromium.launch();
const page = await browser.newPage();
const shoot = async (svg, size, name) => {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0;background:transparent}</style><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" width="${size}" height="${size}">`);
  await page.screenshot({ path: new URL(name, out).pathname, omitBackground: true });
};
await shoot(rounded, 192, 'icon-192.png');
await shoot(rounded, 512, 'icon-512.png');
await shoot(maskable, 512, 'icon-maskable-512.png');
await shoot(maskable, 180, 'apple-touch-icon.png'); // iOS rounds the corners itself
await browser.close();
console.log('icons written');
