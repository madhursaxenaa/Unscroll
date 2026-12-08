/* Shared data shapes. Anything that supplies content (the sample data now,
   TMDB and friends in Phase 2) must produce these. */

export type Cat = 'movie' | 'series' | 'music' | 'podcast' | 'youtube' | 'book' | 'article' | 'audiobook' | 'doc';

/** One row of the hand-entered catalogue: [id, title, by, year, minutes, lang, tags, moods, description, extras?] */
export type RawRow = [string, string, string, number, number, string, string, string, string, RawExtra?];
export interface RawExtra {
  pub?: string;
  url?: string;
  gem?: number | boolean;
  pages?: number;
  total?: string;
  eps?: number | boolean;
  q?: string;
  x?: string;
}

export interface Item {
  id: string;
  c: Cat;
  /** title */
  t: string;
  /** creator / director / author / host */
  by: string;
  /** year */
  y: number;
  /** minutes (episode length for series/podcasts, reading time for articles) */
  m: number;
  /** language code; 'xx' = instrumental / no language */
  l: string;
  /** genres and topics */
  g: string[];
  /** moods */
  md: string[];
  /** description */
  d: string;
  /** contexts this item suits (commute, lunch, bed…) — derived */
  x: string[];
  /** IMDb user rating (snapshot) and IMDb id, when we have them */
  r?: number;
  imdb?: string;
  pub?: string;
  url?: string;
  gem?: number | boolean;
  pages?: number;
  total?: string;
  eps?: number | boolean;
  q?: string;
  /** Real poster or cover from a source that allows showing it. Generated art is the fallback. */
  img?: string;
  /** Who the image comes from, and the page we credit it to. */
  imgSrc?: Artwork['src'];
  imgLink?: string;
}

/** A real cover image and where it came from. */
export interface Artwork {
  img: string;
  src: 'Apple' | 'Open Library' | 'TMDB';
  link?: string;
}

export interface Journey {
  id: string;
  t: string;
  s: string;
  /** hue for the card */
  h: number;
  ids: string[];
  date?: string;
  plan?: string;
  ev?: string;
}

/** [key, label, colour] */
export type AppDef = [string, string, string];

/** [id, date, title, platform, cat, language, tags, description] */
export type ReleaseRow = [string, string, string, string, Cat, string, string, string];
/** [id, date, title, platform, cat, languages, tags, description, journeyId] */
export type ComingRow = [string, string, string, string, Cat, string, string, string, string];

export type Hold = 'weak' | 'good' | 'fading';
export interface TheatreFilm {
  id: string;
  t: string;
  sh: string;
  rel: string;
  l: string;
  by: string;
  g: string[];
  d: string;
  box: string;
  hold: Hold;
  /** likely run in weeks: [earliest leave, latest leave] — an estimate */
  run: [number, number];
  why: string;
  base: number;
  baseNote: string;
  /** press-reported prices by week: week -> [price, source] */
  anch: Record<string, [number, string]>;
}

/** Everything the app needs from a content source. */
export interface Catalogue {
  items: Item[];
  by: Record<string, Item>;
  journeys: Journey[];
  journeyById: Record<string, Journey>;
  apps: AppDef[];
  /** item id -> streaming app key, only where we know it */
  platformOf: Record<string, string>;
  releases: ReleaseRow[];
  coming: ComingRow[];
  releasesWeek: { from: string; to: string };
  theatre: TheatreFilm[];
  curve: Record<Hold, number[]>;
  cities: [string, string][];
  /** where the data came from and when it was last checked, for display */
  meta: {
    source: 'sample' | 'live';
    ratingsChecked: string;
    releasesChecked: string;
    releasesSource: string;
    theatreChecked: string;
    artworkChecked?: string;
  };
}

/** A swappable content source. Phase 1 uses SampleProvider; Phase 2 adds a live one. */
export interface ContentProvider {
  readonly name: string;
  load(): Promise<Catalogue>;
}
