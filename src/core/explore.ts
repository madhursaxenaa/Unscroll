/* Explore: search, category, music collections, filters and sort. Pure logic so it can be tested. */
import type { Cat, Item } from '@/data/types';
import type { Engine } from './engine';
import { CATS } from './vocab';

export interface Explore { cat: 'all' | Cat; q: string; tag: string; lang: string; dur: number; sort: string; col: string }
export const blankExplore = (cat: Explore['cat'] = 'all'): Explore => ({ cat, q: '', tag: '', lang: '', dur: 0, sort: 'fit', col: '' });

/** Items matching the category, search words and music collection. */
export function explorePool(E: Engine, EX: Explore): Item[] {
  let p = E.C.items.filter((i) => EX.cat === 'all' || i.c === EX.cat);
  const q = EX.q.trim().toLowerCase();
  if (q) p = p.filter((i) => (i.t + ' ' + i.by + ' ' + i.g.join(' ') + ' ' + i.d + ' ' + CATS[i.c].n).toLowerCase().includes(q));
  if (EX.cat === 'music' && EX.col) {
    const c = EX.col;
    p = p.filter((i) => (c === 'nostalgic' ? i.md.includes('nostalgic') : c === 'new' ? !E.S.fav.includes(i.id) && (i.gem || i.y >= 2016) : i.x.includes(c)));
  }
  return p;
}
/** The pool after genre, language and length filters, scored and sorted. */
export function exploreResults(E: Engine, EX: Explore) {
  let p = explorePool(E, EX);
  if (EX.tag) p = p.filter((i) => i.g.includes(EX.tag));
  if (EX.lang) p = p.filter((i) => i.l === EX.lang);
  if (+EX.dur) p = p.filter((i) => i.m <= +EX.dur);
  const r = p.map((i) => E.score(i, { all: 1 }) || { it: i, s: 0, why: '' });
  const so: Record<string, (a: typeof r[0], b: typeof r[0]) => number> = {
    rated: (a, b) => (b.it.r || 0) - (a.it.r || 0) || b.s - a.s, fit: (a, b) => b.s - a.s,
    short: (a, b) => a.it.m - b.it.m, new: (a, b) => b.it.y - a.it.y, old: (a, b) => a.it.y - b.it.y,
  };
  return r.sort(so[EX.sort] || so.fit);
}
