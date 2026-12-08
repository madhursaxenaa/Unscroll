/* How items are described and linked. These links open search pages, not verified listings. */
import type { Item } from '@/data/types';
import { pad } from './util';

export const dur = (i: Item): string => {
  switch (i.c) {
    case 'movie': return `${Math.floor(i.m / 60)}h ${pad(i.m % 60)}m`;
    case 'series': return `~${i.m} min episodes`;
    case 'doc': return i.eps ? `~${i.m} min episodes` : `${i.m} min`;
    case 'music': return i.m >= 60 ? 'Live stream' : `~${i.m} min`;
    case 'podcast': return `~${i.m} min episodes`;
    case 'youtube': return `~${i.m} min videos`;
    case 'book': return `${i.pages} pages`;
    case 'article': return `~${i.m} min read`;
    case 'audiobook': return `${i.total} total`;
  }
};
export const sub = (i: Item) => `${i.by} · ${dur(i)}`;

export function link(i: Item): string {
  if (i.url) return i.url;
  const e = encodeURIComponent;
  switch (i.c) {
    case 'movie': case 'series': case 'doc': return 'https://www.justwatch.com/in/search?q=' + e(i.t);
    case 'music': return 'https://open.spotify.com/search/' + e(i.t + ' ' + i.by.split('·')[0]);
    case 'podcast': return 'https://open.spotify.com/search/' + e(i.t);
    case 'youtube': return 'https://www.youtube.com/results?search_query=' + e(i.q || i.t);
    case 'book': return 'https://openlibrary.org/search?q=' + e(i.t + ' ' + i.by);
    case 'audiobook': return 'https://www.audible.in/search?keywords=' + e(i.t);
    default: return 'https://www.justwatch.com/in/search?q=' + e(i.t);
  }
}
export const linkLabel = (i: Item) =>
  ({
    movie: 'Check where to stream (JustWatch)', series: 'Check where to stream (JustWatch)', doc: 'Check where to stream (JustWatch)',
    music: 'Search on Spotify', podcast: 'Search on Spotify', youtube: 'Find on YouTube', book: 'Find on Open Library',
    audiobook: 'Search on Audible', article: 'Read at ' + (i.pub || 'source'),
  })[i.c];

export const justWatch = (title: string) => 'https://www.justwatch.com/in/search?q=' + encodeURIComponent(title);
