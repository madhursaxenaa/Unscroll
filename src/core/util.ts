/* Small helpers, ported from the prototype. Time goes through `now()` so tests can fix the clock. */

let clockFn: () => Date = () => new Date();
/** Tests (and the parity check) can pin "now" to a fixed moment. */
export function setClock(fn: (() => Date) | null) {
  clockFn = fn || (() => new Date());
}
export const now = () => clockFn();

/** FNV-1a hash — gives a stable pseudo-random number per string. */
export const hash = (s: string) => {
  let h = 2166136261;
  for (const ch of String(s)) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
/** Stable pseudo-random number in [0, 1) for a string. */
export const rnd = (s: string) => (hash(s) % 10000) / 10000;
export const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => ymd(now());
export const toMin = (t: string) => {
  const [a, b] = (t || '0:0').split(':').map(Number);
  return a * 60 + (b || 0);
};
export const fromMin = (m: number) => {
  m = ((m % 1440) + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
};
export const nowMin = () => {
  const d = now();
  return d.getHours() * 60 + d.getMinutes();
};
export const hm12 = (t: string) => {
  const m = toMin(t);
  let h = Math.floor(m / 60);
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${pad(m % 60)} ${ap}`;
};
/** Whole days from today to a YYYY-MM-DD date (negative = in the past). */
export const daysTo = (d: string) => {
  const [a, b, c] = d.split('-').map(Number);
  const t = new Date(a, b - 1, c);
  const n = now();
  n.setHours(0, 0, 0, 0);
  return Math.round((t.getTime() - n.getTime()) / 864e5);
};
export const addDays = (n: number) => {
  const d = now();
  d.setDate(d.getDate() + n);
  return ymd(d);
};
/** Add n days to a YYYY-MM-DD date. */
export const addD = (d: string, n: number) => {
  const [a, b, c] = d.split('-').map(Number);
  return ymd(new Date(a, b - 1, c + n));
};
export const uid = () => Math.random().toString(36).slice(2, 9);
export const fmtT = (m: number) =>
  m >= 60 ? (m % 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m / 60} hour${m > 60 ? 's' : ''}`) : `${m} minutes`;
/** "8 Dec" */
export const dmy = (d: string) => new Date(d + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
/** "₹1,250" */
export const rs = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
export const cdTxt = (d: number) => (d > 1 ? `in ${d} days` : d === 1 ? 'tomorrow' : d === 0 ? 'today' : 'out now');
/** Toggle a value in an array in place; returns true if it was added. */
export function toggle<T>(arr: T[], v: T) {
  const i = arr.indexOf(v);
  if (i < 0) arr.push(v);
  else arr.splice(i, 1);
  return i < 0;
}
