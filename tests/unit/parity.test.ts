/* The new engine must give the same answers as the approved prototype.
   Golden answers come from running the prototype itself (scripts/make-golden.mjs). */
import { describe, it, expect, afterAll } from 'vitest';
import fs from 'node:fs';
import { PROFILES, MOMENTS, REC_OPTS, PLANS, QUESTIONS, FOLLOW_UP_CHAIN, BUDGETS, EXPLORES } from '../fixtures.mjs';
import { blankExplore, exploreResults, type Explore } from '@/core/explore';
import { CAT, at, stateFor, engineFor } from './helpers';
import { createEngine, type RecOpts } from '@/core/engine';
import { answer, legacyLink } from '@/core/ask';
import { tPrice, tVerdict } from '@/core/theatre';
import { scene } from '@/core/art';
import { setClock } from '@/core/util';
import type { Plan } from '@/core/state';

const G = JSON.parse(fs.readFileSync(new URL('../golden/prototype.json', import.meta.url), 'utf8'));
const R = (list: { it: { id: string }; s: number; why: string }[]) => list.map((r) => [r.it.id, +r.s.toFixed(6), r.why]);
afterAll(() => setClock(null));

for (const [mName, iso] of Object.entries(MOMENTS)) {
  for (const [pName, prof] of Object.entries(PROFILES)) {
    const g = G.cases[`${pName}@${mName}`];
    describe(`${pName} @ ${mName}`, () => {
      it('Explore search, filters, collections and sort', () => {
        at(iso);
        EXPLORES.forEach((ex, i) => expect(exploreResults(engineFor(prof), { ...blankExplore(), ...ex } as Explore).map((r) => [r.it.id, r.why]), JSON.stringify(ex)).toEqual(g.explore[i]));
      });
      it('taste weights', () => { at(iso); expect(engineFor(prof).weights()).toEqual(g.weights); });
      it('recommendations for every option set', () => {
        at(iso);
        REC_OPTS.forEach((o, i) => expect(R(engineFor(prof).recs(o as RecOpts)), JSON.stringify(o)).toEqual(g.recs[i]));
      });
      it('Pick shortlist for each mode, mood and time', () => {
        at(iso);
        for (const key of Object.keys(g.pick)) {
          const [cat, mood, time] = key.split('|');
          const S = stateFor(prof); S.mood = mood; S.time = +time;
          const E = createEngine(S, CAT); S.pick = { date: E.pickState().date, skip: [], cur: null, n: 0, cat };
          expect(E.pickPool().map((r) => [r.it.id, r.why]), key).toEqual(g.pick[key]);
        }
      });
      it('Daily Edit', () => { at(iso); expect(engineFor(prof).dailyEdit()).toEqual(g.dailyEdit); });
      it('hero, routine, My Day picks, notifications and persona', () => {
        at(iso);
        const S = stateFor(prof); const E = createEngine(S, CAT);
        E.buildRoutine();
        const h = createEngine(S, CAT).heroCtx();
        expect({ t: h.t, s: h.s, r: h.r.map((r) => [r.it.id, r.why]) }).toEqual(g.hero);
        expect(S.routine).toEqual(g.routine);
        const E2 = createEngine(S, CAT);
        const day = { ...E2.dayPicks() };
        expect(day).toEqual(g.day);
        expect(Object.fromEntries(E2.slots().filter((s) => day[s.id]).map((s) => [s.id, E2.slotWhy(s, CAT.by[day[s.id]])]))).toEqual(g.slotWhy);
        expect(E2.persona()).toEqual(g.persona);
        expect(E2.slots().map((s) => { const n = E2.noteFor('slot', s.id); return n && [n.text, n.kind, n.held, n.over]; })).toEqual(g.notes);
      });
      it('plans: collection, phases and reminder', () => {
        at(iso);
        PLANS.forEach((pl0, i) => {
          const S = stateFor(prof); const E = createEngine(S, CAT);
          const pl = JSON.parse(JSON.stringify(pl0)) as Plan;
          E.genPlan(pl);
          S.plans.push(pl);
          const n = E.noteFor('plan', pl.id);
          expect({ items: pl.items, allTags: pl.allTags, phases: E.phases(pl), note: n && [n.text, n.held, n.over] }).toEqual(g.plans[i]);
        });
      });
      it('simulated Ask answers and follow-ups', () => {
        at(iso);
        QUESTIONS.forEach((q, i) => {
          const a = answer(engineFor(prof), q);
          const [t, ids, why, links] = g.ask[i];
          expect([a.t, a.ids, a.why, a.links], q).toEqual([t, ids, why, (links as [string, string][]).map(legacyLink)]);
        });
        const S = stateFor(prof);
        FOLLOW_UP_CHAIN.forEach((q, i) => {
          S.chat.push({ r: 'u', t: q });
          const a = answer(createEngine(S, CAT), q);
          S.chat.push(a);
          expect([a.t, a.ids], q).toEqual(g.chain[i]);
        });
      });
    });
  }
  it(`theatre prices and verdicts @ ${mName}`, () => {
    at(iso);
    const got = CAT.theatre.map((f) => ({
      id: f.id,
      prices: [1, 2, 3, 4, 5, 6, 7, 8].map((w) => tPrice(f, w, CAT.curve)),
      verdicts: BUDGETS.map((b) => tVerdict(f, b, CAT.curve)),
    }));
    expect(got).toEqual(G.theatre[mName]);
  });
}

it('generated cover art matches the prototype', () => {
  for (const [key, svg] of Object.entries(G.art)) {
    const [id, sh] = key.split('|');
    expect(scene(CAT.by[id], sh as 'poster'), key).toBe(svg);
  }
});
