import type { Catalogue, ContentProvider, Item, Cat } from './types';
import { RAW, IMDB, IMDB_DATE } from './sample/catalogue';
import { JOURNEYS } from './sample/journeys';
import { ARTWORK, ARTWORK_CHECKED } from './sample/artwork';
import { APPS, PLATFORM_OF } from './sample/streaming';
import { RELEASES, COMING, RELEASES_WEEK, RELEASES_CHECKED, REL_SRC } from './sample/releases';
import { THEATRE, CURVE, CITIES, THEATRE_CHECKED } from './sample/theatre';
import { contextsOf } from '@/core/context';

/** Turns the hand-entered rows into Items, exactly as the prototype did. */
export function buildItems(): Item[] {
  const items: Item[] = [];
  for (const [c, rows] of Object.entries(RAW) as [Cat, typeof RAW[Cat]][]) {
    for (const r of rows) {
      const [id, t, by, y, m, l, g, md, d, ex] = r;
      let tags = g.split(' ').map((x) => (x === 'personal' ? '' : x)).filter(Boolean);
      if (/personal development/.test(g)) tags = tags.filter((x) => x !== 'development').concat('personal development');
      const { x: explicitCtx = '', ...extra } = ex || {};
      const it: Item = { id, c, t, by, y, m, l, g: tags, md: md.split(' '), d, ...extra, x: [] };
      it.x = contextsOf(it, explicitCtx);
      const rating = IMDB[id];
      if (rating) { it.imdb = rating.imdb; it.r = rating.r; }
      const art = ARTWORK[id];
      if (art) { it.img = art.img; it.imgSrc = art.src; it.imgLink = art.link; }
      items.push(it);
    }
  }
  return items;
}

export function buildSampleCatalogue(): Catalogue {
  const items = buildItems();
  return {
    items,
    by: Object.fromEntries(items.map((i) => [i.id, i])),
    journeys: JOURNEYS,
    journeyById: Object.fromEntries(JOURNEYS.map((j) => [j.id, j])),
    apps: APPS,
    platformOf: PLATFORM_OF,
    releases: RELEASES,
    coming: COMING,
    releasesWeek: RELEASES_WEEK,
    theatre: THEATRE,
    curve: CURVE,
    cities: CITIES,
    meta: {
      source: 'sample',
      ratingsChecked: IMDB_DATE,
      releasesChecked: RELEASES_CHECKED,
      releasesSource: REL_SRC,
      theatreChecked: THEATRE_CHECKED,
      artworkChecked: ARTWORK_CHECKED,
    },
  };
}

export const SampleProvider: ContentProvider = {
  name: 'sample',
  async load() {
    return buildSampleCatalogue();
  },
};
