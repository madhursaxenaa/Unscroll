import type { Item } from '@/data/types';

/** Which moments of the day an item suits (commute, lunch, bed…). Ported from the prototype's ctxOf. */
export function contextsOf(i: Pick<Item, 'c' | 'md' | 'm'>, explicit = ''): string[] {
  const x = new Set(explicit.split(' ').filter(Boolean));
  const has = (a: string[]) => i.md.some((m) => a.includes(m));
  if (i.c === 'music') {
    if (has(['happy', 'relaxed', 'nostalgic'])) x.add('morning');
    if (has(['motivated', 'thrilled'])) x.add('workout');
    if (has(['relaxed', 'focused'])) x.add('bed');
    if (has(['focused'])) x.add('focus');
    x.add('commute');
    if (!has(['focused']) || i.m < 10) x.add('drive');
  }
  if (i.c === 'podcast' || i.c === 'audiobook') {
    x.add('commute');
    x.add('drive');
    x.add('workout');
  }
  if (i.c === 'audiobook' || i.c === 'book') x.add('bed');
  if (i.c === 'book') x.add('commute');
  if (i.c === 'article') {
    x.add('commute');
    if (i.m <= 20) {
      x.add('lunch');
      x.add('morning');
    }
    if (i.m <= 12) x.add('bed');
  }
  if (i.c === 'youtube' && i.m <= 20) {
    x.add('lunch');
    x.add('commute');
  }
  if (['movie', 'series', 'doc'].includes(i.c)) {
    x.add('evening');
    x.add('weekend');
  }
  return [...x];
}
