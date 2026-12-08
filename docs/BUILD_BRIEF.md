# Unscroll: Build Brief for Claude Code

**Product:** Unscroll — Your Life. Curated.
**Owner:** Madhur (product owner; brand and marketing background, not a full-time engineer)
**Date:** 8 December 2026
**Files:** BUILD_BRIEF.md (this brief), CLAUDE.md (short standing notes), BRIEF.md (the original master product brief), prototype/index.html (the approved interactive prototype)

## 1. What we are building

Unscroll is an AI content companion. It decides what you should watch, read or listen to next, so you don't lose an evening scrolling through apps. It learns what you love, how your day runs and which apps you have. Then it gives you a short, confident answer with a one-line reason, instead of an endless feed.

The core promise: open the app and know what to watch in under 10 seconds.

Primary market: India. That shapes the language mix (Hindi, English and regional), the streaming apps (Netflix, Prime Video, JioHotstar, SonyLIV, ZEE5, Apple TV+), the ticketing sites (BookMyShow, District, PVR INOX), INR pricing, and IST times.

## 2. How to work with me

- I'm not a developer. Explain choices in plain language, briefly, and say what each choice costs (money, time, lock-in).
- Before you start each phase, show me a short plan. When you finish, tell me how to run it and what to click to test it.
- Ask before you do anything expensive or hard to undo: paid services, database choices, deleting files, or publishing anything live.
- Work in small steps that each run on their own. Commit to git after every working step, with clear messages.
- If something in this brief conflicts with BRIEF.md, follow this brief and point out the conflict to me.

## 3. The prototype is the spec

`index.html` is a self-contained HTML/CSS/JS prototype. I've reviewed it and approved its features and look. Rebuild what it does, improve the plumbing, and don't redesign it unless I ask.

### Screens and features to carry over

| Area | What it does today | Status |
|---|---|---|
| Onboarding | 10 steps: formats, interests, movies & series (including which streaming apps the user has), music, creators, reading, routine/lifestyle, notification preferences, finish | Real logic, local only |
| Home | Hero tied to the time of day; mood and time chips; personalised rows with a "why this" line; Daily Edit; "Can't decide? Get one pick" button; This Week & This Season row | Real logic over sample data |
| Pick tab | One suggestion at a time. "Not this — show me another" picks again at random, weighted towards the top 15 matches. Also "Seen it", "Save" and "Where to watch". Watch, Listen, Read and Anything modes. Skipped titles return the next day. Respects the user's apps | Real logic. The heart of the product |
| Explore | Search, category and tag filters, sorting (including by rating), collections, Content Journeys | Real logic |
| Content Journeys | Curated sets, e.g. "Prepare for Avengers: Doomsday" (17 Dec) and "Harry Potter Christmas Marathon" (25 Dec), with countdowns, hours left, minutes per day needed, and "Add to My Plans" | Real logic |
| Ask AI | Chat that returns picks with reasons and follow-up chips | Simulated (rule-based) |
| My Day / My Plans | Daily routine slots; plans with prep timelines and countdowns | Real logic |
| Library | Saved, collections, journeys, completed, recent | Real logic |
| Entertainment DNA, profile, privacy | Taste profile, data export and delete | Real logic, local only |
| Notifications | Notification centre with previews | Simulated |
| New this week | OTT releases grouped by day, platform badges, "only on my apps" filter, reminders, Coming Soon | Manual snapshot (8 Dec 2026) |
| In theatres now | Films in cinemas: likely leaving window, time left, earliest OTT date (release + 8 weeks), box-office context, city picker, BookMyShow and District links | Snapshot + estimates |
| Ticket price tracker | Budget slider and seat count, week-by-week price chart (weekend vs cheapest weekday) with budget line, highest/now/lowest, verdict (Buy now / Book a weekday show / Wait for week N / Wait for streaming), price alerts | Model, not data |

### What's sample, simulated or estimated (replace these properly)

- Catalogue: about 200 hand-entered real titles. IMDb ratings are a snapshot from 8 Dec 2026. Covers are generated SVG art.
- Streaming platforms: only 27 titles are tagged, the ones with a stable home.
- Releases and theatre data: typed in by hand from Esquire India and trade reports (Sacnilk, Outlook, Koimoi).
- Theatre run length and ticket prices: a simple model. Only a few press-reported prices are real, and the UI marks them.
- Simulated features: Ask AI, notifications, reminders and price alerts.
- Storage: everything lives in the browser's localStorage under the key `unscroll.v1`.

## 4. Non-negotiables

- **Never invent facts.** No made-up ratings, release dates, prices, box office figures or streaming availability. If data is missing, the UI says so ("Check JustWatch", "Estimate"). Label estimates clearly.
- **Only recommend what the user can watch.** Pick never shows a title that is only on an app they don't have.
- **Every recommendation has a reason.** Keep the one-line "why this".
- **Mobile first.** On a phone, Pick's main actions must fit on one screen with no scrolling. Test at 390 px width.
- **Fast.** Home and Pick should show something useful within about 1 second. Cache external data.
- **Privacy.** Users can see, export and delete their data. Ask for consent before any tracking. Never sell data.
- **Respect sources' terms.** Credit data providers as their terms require (e.g. TMDB). Don't scrape sites whose terms forbid it. Ask first if a feature depends on scraping.
- **Secrets** go in `.env.local`, never in git.
- **Accessibility.** Keyboard navigation, labels on icon buttons, readable contrast, support for reduced motion.

## 5. Design system (match the prototype)

- Theme: dark. Background `#0D0D0F`; surfaces `#17171C` and `#202027`; borders `#2a2a33`.
- Text `#FFFFFF`; muted text `#A1A1AA`.
- Accent gradient: violet `#8B5CF6` to pink `#EC4899`. Soft accent `#d8b4fe`; success `#34d399`.
- Type: Manrope, weights 400–800.
- Shapes: rounded cards (radius 18–26 px), pill chips, generous spacing.
- Navigation: bottom tab bar on mobile and side bar on desktop. Tabs: Home, Explore, Pick, Ask AI, My Day, Library.
- Covers: move to real posters from licensed APIs (e.g. TMDB) once live data is in. Keep the generated art as a fallback.
- Voice: warm, brief and confident. "Not this — show me another", not "Regenerate recommendation".

## 6. Suggested tech stack

- Web app: Next.js with TypeScript, installable PWA from day one.
- Database and auth: Postgres, e.g. Supabase.
- Jobs: scheduled tasks for daily data refresh.
- AI: the Claude API for Ask AI and "why this" lines, with a cost limit per user.
- Mobile apps: React Native / Expo later, sharing logic with the web app.
- Tests: unit tests for recommendation and pick logic; end-to-end tests (Playwright) for key flows.

## 7. Data sources to evaluate

| Need | Candidate | Notes |
|---|---|---|
| Movies and series metadata, posters, cast | TMDB | Free API with attribution rules; also "watch providers" by country |
| Streaming availability (India) | TMDB watch providers, JustWatch (partner), others | Must cover Netflix, Prime, JioHotstar, SonyLIV, ZEE5, Apple TV+ |
| Ratings | TMDB score; IMDb only through a licensed route | Don't scrape IMDb |
| Release calendars | TMDB release dates; platform press pages | Show the date last checked |
| Theatre listings and showtimes | BookMyShow / District / PVR INOX partner feeds | Otherwise deep-link to city listings |
| Ticket prices | Partner feed or permitted daily snapshot | Check terms first; keep the labelled model until then |
| Music | Spotify Web API | |
| Podcasts | Podcast Index | |
| YouTube | YouTube Data API | Watch the quota |
| Books | Google Books / Open Library | |
| Articles | Publisher RSS | |

## 8. Build phases

**Phase 1: Rebuild the prototype as a real app.** Same screens, behaviour and look. Sample catalogue behind a swappable data layer (`ContentProvider`). Scoring and pick logic in tested modules. Installable PWA.
Done when: every feature in section 3 works; tests pass for onboarding, Pick ("Not this", "Seen it", apps filter), Explore filters, journeys and plans, and price tracker verdicts; looks right at 390 px and 1280 px; runs locally with one command.

**Phase 2: Live data.** TMDB incl. India watch providers; then music, podcasts, YouTube, books. Daily refresh job, caching, graceful degradation.
Done when: real posters appear; the apps filter works across the whole catalogue; "New this week" updates itself; each data screen shows when it was last updated.

**Phase 3: Real Ask AI.** Claude API grounded in our catalogue and the user's profile; only titles that exist in our data, with working links. Guardrails for cost, rate limits and off-topic requests.
Done when: ~30 test questions give sensible, grounded answers with no invented titles.

**Phase 4: Accounts, sync and notifications.** Sign-in, synced profile and library, localStorage migration on first sign-in. Web push for reminders (releases, journey countdowns, Daily Edit, price alerts). Price history from permitted sources.
Done when: the owner signs in on phone and laptop and sees the same data, and a test reminder arrives.

**Phase 5: Mobile apps and launch prep.** iOS and Android apps sharing core logic; consent-based analytics; store assets.
Done when: test builds install on the owner's phone.

## 9. Product rules to keep

- **Pick:** shortlist the top 15 matches for the current mode, mood and time, excluding skips and anything not on the user's apps. Choose at random, weighted towards the top. Skips reset daily. "Seen it" marks the title done and moves on.
- **Scoring inputs:** formats, interests, genres, favourites, feedback (love, more, less, not interested), mood, time available, daily context (commute, lunch, bedtime…), language, rating, user's apps (bonus if on their apps, penalty if not).
- **Theatre estimates:** "earliest on OTT" is release + 56 days for Hindi films. Show the likely run as a range, never a promise.
- **Price verdict order:** buy now if this weekend's price fits the budget → book a weekday show → wait for the first week where the weekday price fits (warn if it may have left most screens) → wait for streaming.

## 10. Open questions for the owner

- Brand assets: final logo, app icon, domain name.
- UI languages at launch (English only, or English + Hindi?).
- Monthly budget for paid APIs and hosting.
- Partnerships (BookMyShow, OTT platforms) or affiliate links?
- Launch audience: closed beta or public?
