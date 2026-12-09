# Unscroll — Your Life. Curated.

An AI content companion for India. It tells you what to watch, read or listen to next, with a one-line reason, so you stop scrolling.

This is **Phase 1**: the approved prototype (`docs/prototype/index.html`) rebuilt as a real Next.js + TypeScript app. It has the same screens and behaviour, runs on the sample catalogue, and can be installed on a phone.

**Live:** https://unscroll-self.vercel.app (Vercel, free plan). Anyone with the link can open it; it isn't listed anywhere.

## Run it

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. To try it at phone size, open your browser's developer tools and pick a phone, or use a width of 390 px.

To run the faster production version, which also turns on offline mode and installing to the home screen:

```bash
npm run build && npm start
```

## Test it

| Command | What it checks | Time |
|---|---|---|
| `npm test` | 185 checks on the logic. Picks, scoring, My Day, plans, Explore, Ask, ticket prices and cover art must give exactly the prototype's answers for 4 test users at 5 moments in the week. | ~1 s |
| `npm run test:e2e` | 32 browser tests, each at 390 px (phone) and 1280 px (desktop). They cover onboarding, Pick, Explore filters, journeys and plans, the price tracker, privacy, and offline use. | ~1 min |
| `npm run test:all` | Type check, code style, and both of the above. | ~1.5 min |

The browser tests build the app themselves. The first time they run, `npx playwright install chromium` may be needed on a new machine.

## How it's organised

```
src/
  data/          The catalogue, behind a swappable ContentProvider
    types.ts       What a title, journey, release or film looks like
    sample/        The prototype's hand-entered snapshot (8 Dec 2026)
    sample-provider.ts
  core/          The logic, with no screen code, so it can be tested and reused in mobile apps later
    engine.ts      Scoring, recommendations, Pick, My Day, Daily Edit, plans, notifications
    explore.ts     Search and filters
    theatre.ts     Run estimates, ticket-price model, buy-or-wait verdicts
    ask.ts         Ask AI (rule-based for now; Claude in Phase 3)
    state.ts       What's saved on the device (localStorage key `unscroll.v1`, same as the prototype)
  ui/            The screens (React)
  app/           Next.js entry, the manifest for installing, fonts
public/sw.js     Service worker: saves the app so it opens offline
tests/
  unit/          Logic tests, including the check against the prototype
  e2e/           Browser tests
  golden/        The prototype's own answers, recorded by scripts/make-golden.mjs
```

**Swapping the catalogue.** Every screen gets its data from a `ContentProvider` (`src/data/types.ts`). In Phase 2 a `LiveProvider` built on TMDB and the other APIs replaces `SampleProvider` in `src/ui/App.tsx`. No screen needs to change.

**Checking against the prototype.** `npm run golden` runs the prototype in a headless browser and records its answers. The unit tests then require the new engine to give exactly the same answers. If the prototype is changed on purpose, re-run `npm run golden`.

## What's still sample or simulated

The app says so wherever these appear:

- **Catalogue.** 173 titles with IMDb ratings as of 8 Dec 2026.
- **Cover art.** 70 titles show their real cover from Apple's free iTunes Search API: all 25 books, most podcasts, songs and audiobooks, and a few films. Each one is credited in the title's details. The rest use generated art, including most films and series, which Apple doesn't carry. YouTube topics and articles have no single official image. `node scripts/fetch-artwork.mjs` refreshes the covers; only exact matches are kept, and the script lists any rejected by hand.
- **Streaming availability.** Only 27 titles are tagged. For everything else the app links to JustWatch instead of guessing.
- **Releases, theatre runs and ticket prices.** A snapshot from 8 Dec 2026. Run lengths and prices are estimates from a model, and the few real reported prices are marked.
- **Simulated features.** Ask AI, notifications, reminders and price alerts.

## Publishing

The live site is deployed to Vercel from this folder with `npx vercel deploy --prod`. Once the Vercel account is linked to GitHub, every push to `main` updates the site by itself.

## Secrets

Keys go in `.env.local`, which git ignores. Phase 1 uses no keys.
