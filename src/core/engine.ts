/* The recommendation engine, ported from the prototype rule for rule.
   createEngine(state, catalogue) gives you every piece of logic for one snapshot of the user's data.
   Functions that cache things for the day (Pick, My Day, Daily Edit) write into `state`. */
import type { Catalogue, Item, Cat } from '@/data/types';
import type { State, Plan, Slot, Note } from './state';
import { CATS, CK, GENRES, MUSICG, CONSUMED, MOODMAP, MOODN, PICKCATS, AUDIO, PT, TN } from './vocab';
import { rnd, today, now, nowMin, daysTo, toMin, fromMin, hm12, fmtT, uid, ymd } from './util';
import { dur } from './format';

export interface RecOpts {
  all?: boolean | number;
  cats?: Cat[] | null;
  ex?: string[];
  only?: (i: Item) => boolean;
  lang?: string;
  noEmo?: boolean | number;
  mood?: string;
  time?: number;
  ctx?: string;
  tags?: string[];
  why?: string;
  strict?: boolean;
  gem?: boolean | number;
  recent?: boolean | number;
  classic?: boolean | number;
  seed?: string;
  n?: number;
  mix?: number | null;
}
export interface Rec { it: Item; s: number; why: string }
export interface Hero { t: string; s: string; r: Rec[]; act?: 'plan'; arg?: string }

/** What each kind of moment in the day wants. */
export function kinds(S: State) {
  const driving = S.life.mode === 'car';
  const wk = weekendish();
  const cm = +S.life.cMins || 30;
  return {
    morning: { l: 'Start your day', cats: ['music', 'article', 'podcast'] as Cat[], t: 15, ctx: 'morning' },
    commute: { l: 'Morning commute', cats: (driving ? AUDIO : ['podcast', 'audiobook', 'article', 'music', 'youtube']) as Cat[], t: cm, ctx: driving ? 'drive' : 'commute' },
    workout: { l: 'Workout', cats: ['music', 'podcast'] as Cat[], t: 45, ctx: 'workout' },
    lunch: { l: 'Lunch break', cats: ['article', 'youtube', 'podcast'] as Cat[], t: 15, ctx: 'lunch' },
    home: { l: 'Head home', cats: (driving ? ['music', 'podcast'] : ['music', 'podcast', 'youtube', 'article']) as Cat[], t: cm, ctx: driving ? 'drive' : 'commute' },
    evening: { l: 'Evening entertainment', cats: (wk ? ['movie', 'series', 'doc'] : ['series', 'movie', 'doc']) as Cat[], t: wk ? 180 : 130, ctx: 'evening' },
    bed: { l: 'Before bed', cats: ['book', 'article', 'music', 'audiobook'] as Cat[], t: 30, ctx: 'bed' },
    focus: { l: 'Deep work', cats: ['music'] as Cat[], t: 60, ctx: 'focus' },
  } as Record<string, { l: string; cats: Cat[]; t: number; ctx: string }>;
}
export const KIND_LABELS: [string, string][] = [
  ['morning', 'Start your day'], ['commute', 'Morning commute'], ['workout', 'Workout'], ['lunch', 'Lunch break'],
  ['home', 'Head home'], ['evening', 'Evening entertainment'], ['bed', 'Before bed'], ['focus', 'Deep work'],
];

export const weekendish = () => {
  const d = now(), w = d.getDay();
  return w === 0 || w === 6 || (w === 5 && d.getHours() >= 16);
};

const GOAL_TAGS: Record<string, string[]> = {
  learn: ['science', 'history', 'space'], grow: ['business', 'marketing', 'personal development', 'entrepreneurship'],
  cultures: ['culture', 'travel', 'japan'], informed: ['politics', 'technology'], productivity: ['productivity', 'personal development'],
  hobbies: ['art', 'food', 'photography'], gems: [],
};

export function createEngine(S: State, C: Catalogue) {
  const BY = C.by;
  const APPN: Record<string, string> = Object.fromEntries(C.apps.map((a) => [a[0], a[1]]));
  const APPOF: Record<string, string> = Object.fromEntries(C.apps.map((a) => [a[1], a[0]]));
  let W: Record<string, number> | null = null;

  /* ---------- the user's apps ---------- */
  const hasApps = () => S.subs.length > 0;
  const noApps = () => S.subs.includes('none');
  const appOf = (it: Item) => (it.c === 'youtube' ? 'youtube' : C.platformOf[it.id] || '');
  /** true = on an app you have, false = only on an app you don't have, null = unknown / you haven't told us */
  const onMyApps = (it: Item): boolean | null => {
    const a = appOf(it);
    if (!a || !hasApps()) return null;
    return a === 'youtube' || S.subs.includes(a);
  };
  const driving = () => S.life.mode === 'car';
  const isSaved = (id: string) => S.saved.includes(id);
  const isDone = (id: string) => S.done.includes(id) || S.fb[id] === 'done';
  const liked = () => [...S.fav, ...Object.keys(S.fb).filter((k) => S.fb[k] === 'love' || S.fb[k] === 'more')];

  /* ---------- taste weights ---------- */
  function weights() {
    const w: Record<string, number> = {};
    const add = (t: string, v: number) => (w[t] = (w[t] || 0) + v);
    S.interests.forEach((t) => add(t, 2));
    S.custom.forEach((t) => add(t.toLowerCase(), 2));
    S.genres.forEach((t) => add(t, 2));
    S.music.forEach((t) => add(t, 2));
    S.goals.forEach((g) => (GOAL_TAGS[g] || []).forEach((t) => add(t, 0.7)));
    S.fav.forEach((id) => BY[id] && BY[id].g.forEach((t) => add(t, 0.6)));
    for (const [id, f] of Object.entries(S.fb)) {
      const it = BY[id];
      if (!it) continue;
      const v = ({ love: 1, more: 1.5, less: -1.5, no: -0.7 } as Record<string, number>)[f] || 0;
      it.g.forEach((t) => add(t, v));
    }
    S.done.forEach((id) => BY[id] && BY[id].g.forEach((t) => add(t, 0.3)));
    return w;
  }
  const getWeights = () => W || (W = weights());

  const CTXWHY: Record<string, () => string> = {
    commute: () => `Perfect for your ${S.life.cMins}-minute commute`,
    drive: () => 'Audio only — easy listening while you drive',
    lunch: () => 'Fits a lunch break', bed: () => 'Something calm before you sleep', workout: () => 'Made for your workout',
    morning: () => 'An easy start to the morning', evening: () => 'Sized for your evening', weekend: () => 'Weekend-sized',
    focus: () => 'Good for deep focus',
  };

  /* ---------- scoring: every pick gets a number and a one-line reason ---------- */
  function score(it: Item, o: RecOpts = {}): Rec | null {
    const w = getWeights();
    const f = S.fb[it.id];
    let s = 0;
    const why: [number, string][] = [];
    if (!o.all && (f === 'no' || f === 'done' || S.done.includes(it.id) || (S.fav.includes(it.id) && CONSUMED.includes(it.c)))) return null;
    if (o.lang && it.l !== o.lang && it.l !== 'xx') return null;
    if (o.noEmo && it.md.includes('emotional')) return null;
    if (S.formats.length) s += S.formats.includes(it.c) ? 2 : -1.5;
    let ts = 0, top: string | null = null, tv = 0;
    it.g.forEach((t) => {
      const v = w[t] || 0;
      ts += v;
      if (v > tv) { tv = v; top = t; }
    });
    s += Math.max(-4, Math.min(ts, 7));
    if (top && tv >= 1.8) why.push([3, `Because you're into ${TN(top).toLowerCase().replace('ai', 'AI')}`]);
    for (const id of liked()) {
      const l = BY[id];
      if (!l || l.id === it.id) continue;
      const ov = l.g.filter((t) => it.g.includes(t) && !['drama', 'documentary', 'comedy'].includes(t)).length;
      if (ov >= 2) { s += 1; why.push([3.6 + ov * 0.2, `Because you liked ${l.t}`]); break; }
    }
    if (S.fav.includes(it.id)) { s += 2.5; why.push([4, 'From a creator you follow']); }
    if (it.l !== 'xx') { if (S.langs.includes(it.l)) s += 1; else if (S.langs.length) s -= 2.5; }
    if (it.c === 'music' && it.md.some((m) => S.moods.includes(m))) s += 1;
    if (it.pub && S.pubs.includes(it.pub)) { s += 2; why.push([3.8, `From ${it.pub}, which you read`]); }
    if (it.c === 'book' && S.fic !== 'both') { const fi = it.g.includes('fiction'); if ((S.fic === 'fiction') === fi) s += 1; else s -= 1; }
    if (S.goals.includes('relax') && it.md.some((m) => ['relaxed', 'comfort'].includes(m))) s += 0.6;
    if (S.goals.includes('inspire') && it.md.includes('motivated')) s += 0.6;
    if (S.goals.includes('read') && (it.c === 'book' || it.c === 'article')) s += 0.8;
    if (S.goals.includes('entertainment') && (it.c === 'movie' || it.c === 'series')) s += 0.5;
    if (o.mood) {
      if (o.mood === 'surprise') {
        s += (it.gem ? 2 : 0) + rnd(it.id + now().getTime()) * 4 - (S.formats.includes(it.c) ? 1 : 0);
        why.push([6, 'A surprise pick, a little outside your usual']);
      } else if (it.md.some((x) => (MOODMAP[o.mood!] || []).includes(x))) {
        s += 4;
        why.push([6, o.mood === 'low' ? 'Something gentle to lift your mood' : `Fits your ${MOODN[o.mood].toLowerCase()} mood`]);
      } else s -= 1.5;
    }
    if (o.time) {
      if (it.m <= o.time) { s += 2.5; if (!o.ctx) why.push([5.5, `Fits in your ${fmtT(o.time)}`]); }
      else if (it.m > o.time * 1.25) s -= 6;
    }
    if (o.ctx) {
      if (it.x.includes(o.ctx)) { s += 3; why.push([6.5, CTXWHY[o.ctx]()]); } else s -= 2;
    }
    if (o.tags && o.tags.length) {
      const ov = it.g.filter((t) => o.tags!.includes(t)).length;
      s += ov * 3;
      if (!ov) s -= 5;
      else if (o.why) why.push([8, o.why]);
    }
    if (it.gem && (S.goals.includes('gems') || o.gem)) {
      s += 1.5 + (o.gem ? 3 : 0);
      why.push([o.gem ? 7 : 4.5, 'An underrated gem worth finding']);
    } else if (o.gem) s -= 2;
    if (o.recent) { if (it.y >= 2018) s += 3; else s -= 3; }
    if (o.classic) { if (it.y < 2005) s += 3; else s -= 4; }
    if (it.r) s += (it.r - 7.8) * 0.8;
    {
      const m = onMyApps(it);
      if (m === true && it.c !== 'youtube') { s += 2; why.push([5.8, `On ${APPN[appOf(it)]}, which you have`]); }
      else if (m === false) s -= 4;
    }
    if (f === 'less') s -= 3;
    if (S.notes.some((n) => n.id === it.id)) s -= 0.8;
    s += rnd(it.id + today() + (o.seed || '')) * 1.4;
    why.sort((a, b) => b[0] - a[0]);
    return {
      it, s,
      why: why[0]?.[1] || (S.formats.includes(it.c) ? `Picked for your love of ${CATS[it.c].n.toLowerCase()}` : 'Something different from your usual'),
    };
  }

  function recs(o: RecOpts = {}): Rec[] {
    let pool = C.items;
    if (o.cats) pool = pool.filter((i) => o.cats!.includes(i.c));
    if (o.ex) pool = pool.filter((i) => !o.ex!.includes(i.id));
    if (o.only) pool = pool.filter(o.only);
    let r = pool.map((i) => score(i, o)).filter(Boolean) as Rec[];
    if (o.tags && o.tags.length && o.strict !== false) r = r.filter((x) => x.it.g.some((t) => o.tags!.includes(t)));
    r.sort((a, b) => b.s - a.s);
    if (o.mix) {
      const n: Record<string, number> = {};
      r = r.filter((x) => (n[x.it.c] = (n[x.it.c] || 0) + 1) <= o.mix!);
    }
    return r.slice(0, o.n || 12);
  }

  /* ---------- Pick: one suggestion at a time ---------- */
  function pickState() {
    const t = today();
    if (!S.pick || S.pick.date !== t) S.pick = { date: t, skip: [], cur: null, n: 0, cat: (S.pick && S.pick.cat) || 'watch' };
    return S.pick;
  }
  /** Top 15 for the current mode, mood and time — minus today's skips and anything only on apps you don't have. */
  function pickPool() {
    const P = pickState();
    const cats = (PICKCATS.find((c) => c[0] === P.cat) || PICKCATS[0])[2];
    return recs({ cats, mood: S.mood, time: S.time, n: 60, mix: cats ? null : 3, seed: 'pick' })
      .filter((r) => !P.skip.includes(r.it.id) && onMyApps(r.it) !== false)
      .slice(0, 15);
  }
  /** Choose at random, weighted towards the top of the shortlist. `random` is injectable for tests. */
  function nextPick(random: () => number = Math.random) {
    const P = pickState();
    const pool = pickPool().filter((r) => r.it.id !== P.cur);
    if (!pool.length) { P.cur = null; return; }
    const w = pool.map((_, i) => pool.length - i), tot = w.reduce((a, b) => a + b, 0);
    let x = random() * tot, k = 0;
    while (x > w[k]) { x -= w[k]; k++; }
    P.cur = pool[k].it.id;
    P.n++;
  }
  /** Make sure there is a current pick that still fits; returns the pool and the current rec. */
  function ensurePick(random?: () => number) {
    const P = pickState();
    let pool = pickPool();
    if (!P.cur || !pool.some((r) => r.it.id === P.cur)) { nextPick(random); pool = pickPool(); }
    return { pool, cur: pool.find((r) => r.it.id === P.cur) || null };
  }

  /* ---------- My Day ---------- */
  function buildRoutine() {
    const L = S.life, c = +L.cMins > 0 && L.mode !== 'wfh', dr = L.mode === 'car';
    S.routine = ([
      { id: 'r1', label: 'Start your day', time: fromMin(toMin(L.wake) + 20), kind: 'morning', on: true },
      { id: 'r2', label: dr ? 'Drive to work' : 'Morning commute', time: L.cStart, kind: 'commute', on: c },
      L.gym && { id: 'r3', label: 'Workout', time: L.gym, kind: 'workout', on: true },
      { id: 'r4', label: 'Lunch break', time: L.lunch, kind: 'lunch', on: true },
      { id: 'r5', label: dr ? 'Drive home' : 'Ride home', time: L.home, kind: 'home', on: c },
      { id: 'r6', label: 'Evening entertainment', time: L.eve, kind: 'evening', on: true },
      { id: 'r7', label: 'Before bed', time: fromMin(toMin(L.bed) - 30), kind: 'bed', on: true },
    ].filter(Boolean)) as Slot[];
    S.day = null;
  }
  const slots = () => (S.routine || []).slice().sort((a, b) => toMin(a.time) - toMin(b.time));
  function slotRec(sl: Slot, ex: string[] = [], seed = '') {
    const K = kinds(S);
    const k = K[sl.kind] || K.morning;
    return recs({ cats: k.cats, time: k.t, ctx: k.ctx, ex, seed: sl.id + seed, n: 1 })[0];
  }
  function dayPicks() {
    if (!S.day || S.day.date !== today()) S.day = { date: today(), p: {}, seed: {} };
    const used = Object.values(S.day.p);
    for (const sl of slots()) {
      if (!S.day.p[sl.id]) {
        const ut = used.map((id) => BY[id] && BY[id].t);
        const r = slotRec(sl, [...used, ...C.items.filter((i) => ut.includes(i.t)).map((i) => i.id)], S.day.seed[sl.id] || '');
        if (r) { S.day.p[sl.id] = r.it.id; used.push(r.it.id); }
      }
    }
    return S.day.p;
  }
  function slotWhy(sl: Slot, it: Item) {
    const k = kinds(S)[sl.kind];
    const r = score(it, { all: 1, cats: null, time: k.t, ctx: k.ctx });
    return r ? r.why : '';
  }

  /* ---------- Daily Edit: a small, high-quality set for today ---------- */
  function dailyEdit() {
    if (S.edit && S.edit.date === today() && S.edit.ids.every((id) => BY[id])) return S.edit.ids;
    const order: Cat[] = ['music', 'article', 'podcast', 'youtube', 'movie', 'series', 'book', 'doc', 'audiobook'];
    const pref = order.filter((c) => S.formats.includes(c));
    const use = pref.length ? pref : order;
    const out: string[] = [];
    for (const c of use) {
      if (c === 'series' && out.some((id) => BY[id].c === 'movie')) continue;
      if (c === 'doc' && out.some((id) => ['movie', 'series'].includes(BY[id].c))) continue;
      const r = recs({ cats: [c], seed: 'edit', ex: out, n: 1 })[0];
      if (r && r.s > 2.5) out.push(r.it.id);
      if (out.length >= 5) break;
    }
    if (!out.length) recs({ n: 3, mix: 1 }).forEach((r) => out.push(r.it.id));
    S.edit = { date: today(), ids: out };
    return out;
  }

  /* ---------- Home hero: tied to the time of day or an upcoming plan ---------- */
  function heroCtx(): Hero {
    const d = now(), dow = d.getDay(), nm = nowMin();
    const plan = S.plans.filter((p) => daysTo(p.date) >= 0).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
    if (plan && daysTo(plan.date) <= 45) {
      const ids = plan.items.filter((id) => !plan.done.includes(id) && BY[id]).slice(0, 3);
      if (ids.length) {
        const dt = daysTo(plan.date);
        return {
          t: /^(preparing|getting|starting|learning|prepare)/i.test(plan.name) ? `${plan.name}?` : `Preparing for ${plan.name}?`,
          s: dt === 0 ? "It's today — a last look before you go." : `${dt} day${dt > 1 ? 's' : ''} to go. Here's what's next on your list.`,
          r: ids.map((id) => ({ it: BY[id], s: 0, why: `For ${plan.name}` })), act: 'plan', arg: plan.id,
        };
      }
    }
    const sl = slots().filter((s) => s.on).find((s) => { const t = toMin(s.time); return nm >= t - 50 && nm <= t + 40; });
    const T: Record<string, string> = {
      morning: 'Start your day well.', commute: driving() ? 'Your drive, curated — audio only.' : 'Your morning commute, curated.',
      workout: 'Your workout, soundtracked.', lunch: 'Make the most of your lunch break.',
      home: driving() ? 'Your drive home, sorted.' : 'Your ride home, sorted.', evening: 'Your evening, sorted.',
      bed: 'Something interesting before you sleep.', focus: 'Settle into deep work.',
    };
    let title: string, subt: string, o: RecOpts;
    if ((dow === 5 && nm >= 17 * 60) || dow === 6 || (dow === 0 && nm < 20 * 60)) {
      title = dow === 5 ? 'Your Friday night, sorted.' : 'Your weekend, curated.';
      subt = "Films and series you haven't seen yet.";
      o = { cats: ['movie', 'series', 'doc'], ctx: 'weekend' };
    } else if (sl) {
      title = T[sl.kind];
      const k = kinds(S)[sl.kind];
      subt = `${sl.label} · ${hm12(sl.time)}${sl.kind === 'commute' || sl.kind === 'home' ? ` · ${S.life.cMins} min` : ''}`;
      o = { cats: k.cats, ctx: k.ctx, time: k.t };
    } else if (nm < 11 * 60) { title = 'Your morning, curated.'; subt = 'Easy picks to start the day.'; o = { ctx: 'morning', cats: ['music', 'article', 'podcast'] }; }
    else if (nm < 16 * 60) { title = 'Make the most of your break.'; subt = 'Short, worthwhile picks.'; o = { time: 15, cats: ['article', 'youtube', 'podcast'] }; }
    else if (nm < 22 * 60) { title = 'Your evening, sorted.'; subt = 'Something good for tonight.'; o = { ctx: 'evening', cats: ['movie', 'series', 'doc'] }; }
    else { title = 'Something interesting before you sleep.'; subt = 'Calm, short and good.'; o = { ctx: 'bed', cats: ['book', 'article', 'music'] }; }
    return { t: title, s: subt, r: recs({ ...o, mood: S.mood, n: 3, seed: 'hero' }) };
  }

  /* ---------- Entertainment DNA persona ---------- */
  function persona(): [string, string] {
    const w = weights();
    const sum = (a: string[]) => a.reduce((t, k) => t + (w[k] || 0), 0);
    const f = S.formats;
    const c: [string, number, string][] = [
      ['The Knowledge Seeker', sum(['science', 'space', 'history', 'ai', 'psychology']) + (f.includes('article') ? 1 : 0) + (f.includes('doc') ? 1 : 0), 'science, history and how things work'],
      ['The Cinematic Soul', sum(GENRES) / 2 + (f.includes('movie') ? 2 : 0) + (f.includes('series') ? 1.5 : 0), 'film and series genres'],
      ['The Music Voyager', sum(MUSICG) + (f.includes('music') ? 2 : 0), 'music genres and listening moods'],
      ['The Culture Enthusiast', sum(['culture', 'travel', 'food', 'japan', 'art']), 'culture, travel and food'],
      ['The Creative Thinker', sum(['marketing', 'art', 'architecture', 'photography', 'fashion']), 'marketing, art and design'],
      ['The Lifelong Learner', sum(['personal development', 'productivity', 'business', 'entrepreneurship', 'finance']) + (f.includes('book') ? 1 : 0) + (f.includes('podcast') ? 1 : 0), 'growth, business and books'],
    ];
    c.sort((a, b) => b[1] - a[1]);
    if (c[0][1] < 2) return ['The Curious Explorer', 'a wide spread of picks — nothing dominates yet'];
    if (c[1][1] > c[0][1] * 0.85 && c[0][1] > 3) return ['The Curious Explorer', `a near-even mix of ${c[0][2]} and ${c[1][2]}`];
    return [c[0][0], c[0][2]];
  }

  /* ---------- My Plans ---------- */
  function kwTags(s: string) {
    s = s.toLowerCase();
    const out: string[] = [];
    ([
      [/japan|tokyo|kyoto|osaka/, ['japan', 'culture', 'food']], [/rome|italy/, ['rome', 'history']],
      [/marvel|avengers|doomsday|mcu|x-men/, ['mcu', 'superhero']], [/formula|\bf1\b/, ['f1', 'automobiles']], [/market|brand/, ['marketing']],
      [/financ|money|invest/, ['finance']], [/\bai\b|artificial/, ['ai']], [/space|astronom/, ['space']], [/photo/, ['photography']],
      [/fitness|gym|run/, ['fitness']], [/history/, ['history']], [/startup|founder/, ['entrepreneurship']], [/psycholog/, ['psychology']],
    ] as [RegExp, string[]][]).forEach(([r, t]) => { if (r.test(s)) out.push(...t); });
    return out;
  }
  /** Build a plan's collection from its type, chosen topics and words in its name. */
  function genPlan(pl: Plan) {
    const tags = [...new Set([...PT[pl.type].tags, ...pl.tags, ...kwTags(pl.name + ' ' + pl.desc)])];
    pl.allTags = tags;
    const r = recs({ tags, cats: pl.fmts.length ? pl.fmts : null, n: 14, why: `For ${pl.name}`, seed: pl.id + (pl.gen || 0), strict: true });
    const strong = r.filter((x) => x.it.g.filter((t) => tags.includes(t)).length >= 1);
    pl.items = strong.map((x) => x.it.id);
    pl.done = (pl.done || []).filter((id) => pl.items.includes(id));
  }
  /** Split a plan into up to four weekly phases ahead of its date. */
  function phases(pl: Plan): [string, string[]][] {
    const d = Math.max(0, daysTo(pl.date));
    const n = Math.max(1, Math.min(4, Math.ceil((d + 1) / 7)));
    const per = Math.ceil(pl.items.length / n);
    const out: [string, string[]][] = [];
    for (let i = 0; i < n; i++) {
      const ids = pl.items.slice(i * per, (i + 1) * per);
      if (!ids.length) continue;
      const lab = n === 1 ? (d <= 0 ? 'Today' : `Over the next ${d} day${d === 1 ? '' : 's'}`) : i === 0 ? 'This week' : i === n - 1 ? 'Final days before' : `Week ${i + 1}`;
      out.push([lab, ids]);
    }
    return out;
  }
  /** Minutes still needed to finish a plan: books ~1.5 min/page, audiobooks by length, series/podcasts ~2 episodes. */
  function planMinutesLeft(pl: Plan) {
    return pl.items.filter((id) => !pl.done.includes(id) && BY[id]).reduce((t, id) => {
      const it = BY[id];
      return t + (it.c === 'book' ? (it.pages || 0) * 1.5 : it.c === 'audiobook' ? parseFloat((it.total || '0').replace('~', '')) * 60 : ['series', 'podcast'].includes(it.c) ? it.m * 2 : it.m);
    }, 0);
  }
  /** Minutes left in a journey (series count as ~3 episodes). */
  function journeyMinutesLeft(ids: string[]) {
    return ids.filter((id) => !isDone(id)).reduce((t, id) => t + (BY[id].c === 'series' ? BY[id].m * 3 : BY[id].m), 0);
  }

  /* ---------- notifications (simulated previews) ---------- */
  const CAP = { light: 1, balanced: 3, frequent: 5 };
  const inQuiet = (m: number) => {
    const a = toMin(S.notif.qFrom), b = toMin(S.notif.qTo);
    return a <= b ? m >= a && m < b : m >= a || m < b;
  };
  function noteFor(kind: 'slot' | 'plan', ref: string): Note | null {
    let it: Item | undefined, text: string, t = nowMin();
    const plan = kind === 'plan' ? S.plans.find((p) => p.id === ref) : null;
    if (plan) {
      it = BY[plan.items.find((id) => !plan.done.includes(id)) || ''];
      const d = daysTo(plan.date);
      if (!it) return null;
      text = `${plan.name} is ${d > 0 ? d + ' day' + (d > 1 ? 's' : '') + ' away' : 'today'}. Next on your list: ${it.t} (${dur(it)}).`;
      t = toMin('09:00');
    } else {
      const sl = S.routine && S.routine.find((s) => s.id === ref);
      if (!sl) return null;
      t = toMin(sl.time);
      const p = dayPicks();
      it = BY[p[sl.id]] || slotRec(sl)?.it;
      if (!it) return null;
      const d = dur(it);
      const lunchT = kinds(S).lunch.t;
      text = ({
        morning: `Good morning. Start the day with ${it.t} — ${d}.`,
        commute: driving() ? `Heading out? Tap once to start ${it.t} — audio only, ${d}. No reading while you drive.` : `Heading to work? Make your commute worthwhile with ${it.t} (${d}).`,
        workout: `Workout time. ${it.t} is queued — ${d}.`,
        lunch: `Have ${lunchT} minutes? Here's something interesting: ${it.t}.`,
        home: driving() ? `Time to head home? Tap once to play ${it.t} — audio only.` : `Time to head home? Here's ${it.t} to help you unwind.`,
        evening: weekendish() ? `${now().getDay() === 5 ? 'Friday night, sorted.' : 'Your weekend, curated.'} Tonight: ${it.t}.` : `Evening plans? ${it.t} — ${d}.`,
        bed: `Before you sleep, here's ${it.t} — ${d}.`,
        focus: `Deep-work time. ${it.t} will keep you in the zone.`,
      } as Record<string, string>)[sl.kind] || `${it.t} — ${d}.`;
    }
    const todayN = S.notes.filter((n) => ymd(new Date(n.at)) === today()).length;
    return {
      nid: uid(), id: it.id, text, kind: plan ? 'Plan reminder' : (S.routine!.find((s) => s.id === ref) || { label: '' }).label,
      at: now().getTime(), held: inQuiet(t), heldTill: S.notif.qTo, over: todayN >= CAP[S.notif.freq],
    };
  }
  /** Choose the next moment to preview (or a given slot / plan), and record it. Returns the note, or a reason it couldn't. */
  function simulate(ref?: string): { note?: Note; error?: 'off' | 'nothing' } {
    let kind: 'slot' | 'plan' = 'slot';
    if (!ref) {
      const allow: Record<string, string> = { morning: 'morning', commute: 'commute', home: 'commute', workout: 'morning', lunch: 'lunch', evening: 'evening', bed: 'bedtime', focus: 'morning' };
      const cands: ['slot' | 'plan', string, number][] = slots().filter((s) => s.on && S.notif.slots.includes(allow[s.kind])).map((s) => ['slot', s.id, toMin(s.time)]);
      if (S.notif.slots.includes('events')) S.plans.filter((p) => p.notify && daysTo(p.date) >= 0).forEach((p) => cands.push(['plan', p.id, toMin('09:00')]));
      if (!cands.length) return { error: 'off' };
      const nm = nowMin();
      cands.sort((a, b) => ((a[2] - nm + 1440) % 1440) - ((b[2] - nm + 1440) % 1440));
      const c = cands[S.simI % cands.length];
      S.simI++;
      kind = c[0];
      ref = c[1];
    } else if (S.plans.some((p) => p.id === ref)) kind = 'plan';
    const n = noteFor(kind, ref);
    if (!n) return { error: 'nothing' };
    S.notes.push(n);
    S.notes = S.notes.slice(-40);
    return { note: n };
  }

  return {
    S, C, BY, APPN, APPOF,
    hasApps, noApps, appOf, onMyApps, driving, isSaved, isDone, liked,
    weights, score, recs,
    pickState, pickPool, nextPick, ensurePick,
    buildRoutine, slots, slotRec, dayPicks, slotWhy, kinds: () => kinds(S),
    dailyEdit, heroCtx, persona,
    kwTags, genPlan, phases, planMinutesLeft, journeyMinutesLeft,
    inQuiet, noteFor, simulate,
    unread: () => S.notes.filter((n) => n.at > S.seen).length,
  };
}
export type Engine = ReturnType<typeof createEngine>;
export { CK };
