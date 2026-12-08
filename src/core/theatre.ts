/* In-theatre run estimates and the ticket price model.
   These are ESTIMATES from a simple model, anchored on the few press-reported prices.
   The UI must label them as such. */
import type { TheatreFilm, Hold } from '@/data/types';
import { daysTo, addD, dmy, rs } from './util';

/** Hindi films usually reach streaming 8 weeks (56 days) after release. */
export const OTT_WINDOW_DAYS = 56;

export const weekOf = (f: TheatreFilm) => Math.max(1, Math.floor(-daysTo(f.rel) / 7) + 1);
export const earliestOtt = (f: TheatreFilm) => addD(f.rel, OTT_WINDOW_DAYS);

export interface WeekPrice {
  /** typical weekend price */
  typ: number;
  /** cheapest weekday show */
  low: number;
  /** true if a reported (real) price anchors this week */
  real: boolean;
  note: string;
}

/** Typical weekend price and cheapest weekday price for week `w` of the run. */
export function tPrice(f: TheatreFilm, w: number, curve: Record<Hold, number[]>): WeekPrice {
  const a = f.anch[w];
  const typ = a && a[0] > 150 ? a[0] : Math.round((f.base * curve[f.hold][Math.min(w - 1, 7)]) / 5) * 5;
  const low = a && a[0] <= 150 ? a[0] : Math.max(99, Math.round((typ * 0.62) / 5) * 5);
  return { typ, low, real: !!a, note: a ? a[1] : '' };
}

export type VerdictKind = 'buy' | 'wait' | 'ott';
export interface Verdict { k: VerdictKind; t: string; s: string }

/** Buy now → book a weekday show → wait for the first week the weekday price fits → wait for streaming. */
export function tVerdict(f: TheatreFilm, budget: number, curve: Record<Hold, number[]>): Verdict {
  const cw = weekOf(f), last = f.run[1], ott = earliestOtt(f), P = (w: number) => tPrice(f, w, curve);
  const nowP = P(cw);
  if (cw > last) return { k: 'ott', t: 'Probably leaving theatres', s: `Most screens will have dropped it by now. It can reach streaming from about ${dmy(ott)} at the earliest.` };
  if (nowP.typ <= budget) return { k: 'buy', t: 'Buy now — fits your budget', s: `Weekend tickets this week should be around ${rs(nowP.typ)}, inside your ${rs(budget)} limit.` };
  if (nowP.low <= budget) return { k: 'buy', t: 'Book a weekday show this week', s: `Weekend seats run about ${rs(nowP.typ)}, but Mon–Thu morning shows should be close to ${rs(nowP.low)}. Check for Tuesday offers.` };
  for (let w = cw + 1; w <= last; w++) {
    const p = P(w);
    if (p.low <= budget) {
      const st = addD(f.rel, (w - 1) * 7);
      return {
        k: 'wait', t: `Wait for week ${w} (from ${dmy(st)})`,
        s: `Weekday tickets should drop to about ${rs(p.low)}. ${w > f.run[0] ? 'Risky: it may be down to a few shows by then.' : 'It should still be showing widely.'}`,
      };
    }
  }
  return { k: 'ott', t: 'Wait for streaming', s: `Prices probably won't reach ${rs(budget)} while it is still in theatres. Hindi films usually reach OTT 8 weeks after release, so about ${dmy(ott)}.` };
}

/** Likely leaving window, time left, earliest OTT date — for the "Now showing" card. */
export function runInfo(f: TheatreFilm) {
  const cw = weekOf(f);
  const a = addD(f.rel, f.run[0] * 7), b = addD(f.rel, f.run[1] * 7);
  const left = Math.max(0, daysTo(b));
  return {
    week: cw,
    leaving: cw > f.run[1] ? 'Leaving' : `${dmy(a)}–${dmy(b)}`,
    left: left > 13 ? `~${Math.round(left / 7)} weeks` : left ? `~${left} days` : 'Leaving',
    ott: dmy(earliestOtt(f)),
  };
}

/** Summary numbers for the price tracker card. */
export function priceSummary(f: TheatreFilm, curve: Record<Hold, number[]>) {
  const cw = weekOf(f);
  const pts = [...Array(f.run[1])].map((_, i) => tPrice(f, i + 1, curve));
  return {
    pts,
    hi: Math.max(...pts.map((p) => p.typ)),
    lo: Math.min(...pts.map((p) => p.low)),
    now: tPrice(f, Math.min(cw, f.run[1]), curve),
  };
}
