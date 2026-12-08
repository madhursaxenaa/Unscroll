/* The product rules from BUILD_BRIEF.md §9, tested directly. */
import { describe, it, expect, afterEach } from 'vitest';
import { PROFILES } from '../fixtures.mjs';
import { CAT, at, stateFor } from './helpers';
import { createEngine } from '@/core/engine';
import { tVerdict, tPrice, weekOf, earliestOtt, runInfo } from '@/core/theatre';
import { setClock, daysTo } from '@/core/util';
import type { TheatreFilm } from '@/data/types';

afterEach(() => setClock(null));
const TUE = '2026-12-08T13:30:00';

describe('Pick', () => {
  it('shortlists at most 15, all with a reason', () => {
    at(TUE);
    const E = createEngine(stateFor(PROFILES.cinephile), CAT);
    const pool = E.pickPool();
    expect(pool.length).toBe(15);
    for (const r of pool) expect(r.why.length).toBeGreaterThan(5);
  });

  it('never shows a title that is only on an app the user does not have', () => {
    at(TUE);
    for (const subs of [['netflix'], ['prime'], ['sonyliv', 'zee5'], ['none'], ['jiohotstar', 'appletv']]) {
      for (const cat of ['watch', 'any']) {
        const S = stateFor({ ...PROFILES.cinephile, subs });
        const E = createEngine(S, CAT);
        E.pickState().cat = cat;
        for (const r of E.pickPool()) {
          const app = CAT.platformOf[r.it.id];
          if (app) expect(subs, `${r.it.t} is on ${app}`).toContain(app);
        }
      }
    }
  });

  it('"Not this" skips the current pick, and the skip is forgotten the next day', () => {
    at(TUE);
    const S = stateFor(PROFILES.cinephile);
    let E = createEngine(S, CAT);
    E.ensurePick(() => 0); // weighted random with 0 = the top match
    const first = S.pick!.cur!;
    expect(first).toBe(E.pickPool()[0].it.id);
    // Not this
    S.pick!.skip.push(first);
    E = createEngine(S, CAT);
    E.nextPick(() => 0.5);
    expect(S.pick!.cur).not.toBe(first);
    expect(E.pickPool().some((r) => r.it.id === first)).toBe(false);
    // next day
    at('2026-12-09T13:30:00');
    E = createEngine(S, CAT);
    expect(E.pickState().skip).toEqual([]);
    expect(E.pickPool().some((r) => r.it.id === first)).toBe(true);
  });

  it('chooses at random, weighted towards the top of the shortlist', () => {
    at(TUE);
    const S = stateFor(PROFILES.cinephile);
    const counts: Record<string, number> = {};
    let seed = 1;
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const E = createEngine(S, CAT);
    const pool = E.pickPool();
    for (let i = 0; i < 3000; i++) {
      S.pick!.cur = null;
      E.nextPick(random);
      counts[S.pick!.cur!] = (counts[S.pick!.cur!] || 0) + 1;
    }
    const top = counts[pool[0].it.id] || 0, bottom = counts[pool[pool.length - 1].it.id] || 0;
    expect(Object.keys(counts).length).toBeGreaterThan(10); // it varies
    expect(top).toBeGreaterThan(bottom * 5); // weights 15:1
  });

  it('"Seen it" marks the title done; it never comes back', () => {
    at(TUE);
    const S = stateFor(PROFILES.cinephile);
    let E = createEngine(S, CAT);
    E.ensurePick(() => 0);
    const id = S.pick!.cur!;
    S.done.push(id); S.fb[id] = 'done';
    E = createEngine(S, CAT);
    E.nextPick(() => 0);
    expect(S.pick!.cur).not.toBe(id);
    expect(E.pickPool().some((r) => r.it.id === id)).toBe(false);
    at('2026-12-20T13:30:00');
    expect(createEngine(S, CAT).pickPool().some((r) => r.it.id === id)).toBe(false);
  });

  it('respects the mode: Listen only offers audio, Read only books and articles', () => {
    at(TUE);
    const S = stateFor(PROFILES.cinephile);
    const E = createEngine(S, CAT);
    E.pickState().cat = 'listen';
    expect(E.pickPool().length).toBeGreaterThan(0);
    for (const r of E.pickPool()) expect(['podcast', 'music', 'audiobook']).toContain(r.it.c);
    E.pickState().cat = 'read';
    for (const r of E.pickPool()) expect(['book', 'article']).toContain(r.it.c);
  });

  it('tells you when the shortlist runs out', () => {
    at(TUE);
    const S = stateFor(PROFILES.cinephile);
    const E = createEngine(S, CAT);
    for (let i = 0; i < 200 && E.pickPool().length; i++) S.pick!.skip.push(...E.pickPool().map((r) => r.it.id));
    E.nextPick();
    expect(S.pick!.cur).toBeNull();
  });
});

describe('scoring', () => {
  it('gives a bonus for titles on your apps and a penalty for titles only on apps you lack', () => {
    at(TUE);
    const it = CAT.by.s4; // Netflix
    const yes = createEngine(stateFor({ ...PROFILES.cinephile, subs: ['netflix'] }), CAT).score(it, { all: 1 })!;
    const no = createEngine(stateFor({ ...PROFILES.cinephile, subs: ['prime'] }), CAT).score(it, { all: 1 })!;
    const unknown = createEngine(stateFor({ ...PROFILES.cinephile, subs: [] }), CAT).score(it, { all: 1 })!;
    expect(yes.s - unknown.s).toBeCloseTo(2);
    expect(unknown.s - no.s).toBeCloseTo(4);
    expect(yes.why).toBe('On Netflix, which you have');
  });

  it('feedback moves recommendations: "Not interested" removes, "Less like this" demotes', () => {
    at(TUE);
    const S = stateFor(PROFILES.cinephile);
    const before = createEngine(S, CAT).recs({ cats: ['movie'], n: 30 });
    const target = before[0].it.id;
    S.fb[target] = 'no';
    expect(createEngine(S, CAT).recs({ cats: ['movie'], n: 30 }).some((r) => r.it.id === target)).toBe(false);
    const second = before[1].it.id;
    S.fb[second] = 'less';
    const after = createEngine(S, CAT).recs({ cats: ['movie'], n: 30 });
    expect(after.findIndex((r) => r.it.id === second)).toBeGreaterThan(0);
  });

  it('different onboarding choices produce different recommendations', () => {
    at(TUE);
    const a = createEngine(stateFor(PROFILES.cinephile), CAT).recs({ n: 10 }).map((r) => r.it.id);
    const b = createEngine(stateFor(PROFILES.listener), CAT).recs({ n: 10 }).map((r) => r.it.id);
    expect(a.filter((x) => b.includes(x)).length).toBeLessThan(3);
  });

  it('time available filters out things that are far too long', () => {
    at(TUE);
    for (const r of createEngine(stateFor(PROFILES.cinephile), CAT).recs({ time: 30, n: 12 })) expect(r.it.m).toBeLessThanOrEqual(30 * 1.25);
  });
});

describe('Explore-style filtering', () => {
  it('every item has the fields filters rely on', () => {
    for (const i of CAT.items) {
      expect(i.t && i.c && i.l && Array.isArray(i.g) && Array.isArray(i.x)).toBeTruthy();
      expect(typeof i.m).toBe('number');
    }
  });
});

describe('journeys and plans', () => {
  it('journey countdown and minutes per day', () => {
    at(TUE);
    const S = stateFor(PROFILES.cinephile);
    const E = createEngine(S, CAT);
    const j = CAT.journeyById.j2;
    expect(daysTo(j.date!)).toBe(9);
    const left = E.journeyMinutesLeft(j.ids);
    // all 7 picks (series count 3 episodes)
    const expected = j.ids.reduce((t, id) => t + (CAT.by[id].c === 'series' ? CAT.by[id].m * 3 : CAT.by[id].m), 0);
    expect(left).toBe(expected);
    S.done.push(j.ids[0]);
    expect(createEngine(S, CAT).journeyMinutesLeft(j.ids)).toBe(expected - CAT.by[j.ids[0]].m);
  });

  it('a plan builds a relevant collection split into phases before its date', () => {
    at(TUE);
    const S = stateFor(PROFILES.cinephile);
    const E = createEngine(S, CAT);
    const pl = { id: 'x', name: 'Trip to Japan', type: 'trip', desc: '', date: '2027-01-05', tags: [], fmts: [], prep: 30, notify: true, done: [], gen: 0, items: [], allTags: [] };
    E.genPlan(pl);
    expect(pl.items.length).toBeGreaterThan(5);
    for (const id of pl.items) expect(CAT.by[id].g.some((t) => pl.allTags.includes(t as never))).toBe(true);
    const ph = E.phases(pl);
    expect(ph.length).toBe(4);
    expect(ph.flatMap((p) => p[1])).toEqual(pl.items);
  });
});

describe('theatre estimates and ticket verdicts', () => {
  const film = (over: Partial<TheatreFilm>): TheatreFilm => ({
    id: 't', t: 'Test', sh: 'Test', rel: '2026-12-04', l: 'Hindi', by: '', g: [], d: '', box: '', hold: 'weak', run: [2, 3], why: '', base: 300, baseNote: '', anch: {}, ...over,
  });

  it('earliest OTT is release + 56 days', () => {
    expect(earliestOtt(film({}))).toBe('2027-01-29');
  });

  it('shows the run as a range', () => {
    at(TUE);
    expect(runInfo(film({})).leaving).toMatch(/–/);
  });

  it('verdict order: buy now → weekday show → wait for week N → wait for streaming', () => {
    at(TUE); // week 1 of a film released 4 Dec
    const f = film({});
    const p1 = tPrice(f, 1, CAT.curve);
    expect(tVerdict(f, p1.typ, CAT.curve).t).toBe('Buy now — fits your budget');
    expect(tVerdict(f, p1.low, CAT.curve).t).toBe('Book a weekday show this week');
    const p2 = tPrice(f, 2, CAT.curve);
    expect(p2.low).toBeLessThan(p1.low);
    const wait = tVerdict(f, p2.low, CAT.curve);
    expect(wait.k).toBe('wait');
    expect(wait.t).toMatch(/^Wait for week 2/);
    expect(wait.s).toMatch(/still be showing widely/);
    const p3 = tPrice(f, 3, CAT.curve);
    expect(tVerdict(f, p3.low, CAT.curve).s).toMatch(/Risky/); // week 3 is past the early end of the run
    expect(tVerdict(f, 50, CAT.curve)).toMatchObject({ k: 'ott', t: 'Wait for streaming' });
  });

  it('a film past its run says it is probably leaving', () => {
    at('2027-01-10T12:00:00');
    expect(weekOf(film({}))).toBeGreaterThan(3);
    expect(tVerdict(film({}), 1000, CAT.curve).t).toBe('Probably leaving theatres');
  });

  it('reported prices are used and flagged as real', () => {
    const f = film({ anch: { '1': [325, 'Sacnilk'], '3': [99, 'Outlook'] } });
    expect(tPrice(f, 1, CAT.curve)).toMatchObject({ typ: 325, real: true });
    expect(tPrice(f, 3, CAT.curve)).toMatchObject({ low: 99, real: true });
    expect(tPrice(f, 2, CAT.curve).real).toBe(false);
  });
});
