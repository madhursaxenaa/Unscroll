# Unscroll — project notes for Claude Code

Unscroll is an AI content companion. It tells people what to watch, read or listen to next, so they stop scrolling. The tagline is "Your Life. Curated."
The owner is a brand manager, not a full-time engineer. Explain technical choices in plain language and ask before making decisions that are expensive or hard to undo.

## What's in this folder
- `BRIEF.md` — the master product brief. It is the source of truth for scope and tone.
- `index.html` — a working, self-contained prototype (HTML/CSS/JS, no build step). Open it in a browser to see every screen. The owner has reviewed and approved its features and design, so treat it as the spec.

## What the prototype does
- **Onboarding.** Covers formats, interests, genres, music, creators, reading, the user's daily routine and notification preferences. It also asks which streaming apps the user has.
- **Home.** Includes:
  - a hero tied to the time of day;
  - mood and time chips;
  - personalised rows, each with a "why this" line;
  - the Daily Edit;
  - a "This Week & This Season" row.
- **Pick tab.** Shows one suggestion at a time. "Not this" picks again at random, weighted towards the best matches. Users can also mark a title as seen or save it.
- **Explore.** Search, filters, collections and Content Journeys, for example "Prepare for Avengers: Doomsday" and "Harry Potter Christmas Marathon".
- **Ask AI.** Simulated with rule-based parsing. It needs to become real.
- **My Day and My Plans.** Prep timelines that count down to an event.
- **Library, Entertainment DNA, notification centre (simulated) and privacy controls.**
- **New this week.** OTT releases, filtered by the user's apps, plus a Coming Soon list.
- **In theatres now.** Shows how long each film is likely to run and when it can reach streaming, with booking links.
- **Ticket price tracker.** Modelled on BuyHatke: week-by-week price curves, the user's budget, a buy-or-wait verdict and price alerts.
- **Storage.** All state is in localStorage under the key `unscroll.v1`.

## Things that are placeholders or snapshots (be honest about these in the UI)
- **Catalogue.** About 200 hand-entered real titles. IMDb ratings are a snapshot from 8 Dec 2026. Covers are generated SVG art, not posters.
- **Streaming platforms.** Only about 27 titles are tagged, and only where the home platform is stable (originals, Disney titles on JioHotstar, Ghibli films on Netflix in India).
- **Releases and theatre data.** A manual snapshot from 8 Dec 2026, based on Esquire India and trade reports.
- **Theatre run length and ticket prices.** These are a model, not data. Only a few prices are real, and those are marked in the UI.
- **Simulated features.** Ask AI, notifications, reminders and price alerts are all simulated.

## Roadmap (do one phase at a time, test, then show the owner)
1. **Rebuild as a real app.** Use Next.js and TypeScript with the same screens and behaviour. Keep the sample catalogue at first, behind a data layer that can be swapped out. Make it an installable PWA. Add tests for onboarding, Pick, Explore filters and plans.
2. **Live data.**
   - TMDB for titles, posters, ratings and watch providers (credit TMDB as its terms require).
   - Release calendars.
   - Spotify, YouTube, Podcast Index and Google Books.
   - Cache API responses, and handle the case where a service is down.
3. **Real Ask AI.** Use the Claude API, grounded in the catalogue and the user's profile. It must only recommend titles that exist, and should prefer titles on the user's streaming apps.
4. **Accounts and sync.** Real push notifications and reminders. Price alerts should run from a daily job that records ticket prices. Check each source's terms of service first, and prefer official or partner feeds.
5. **Mobile apps.** Build them, for example with React Native or Expo, reusing the shared logic.

## Conventions
- Never invent ratings, release dates, prices or availability. If data is missing, say so in the UI.
- Keep secrets in `.env.local` and never commit them.
- Mobile first: Pick's main buttons must fit on one phone screen without scrolling.
