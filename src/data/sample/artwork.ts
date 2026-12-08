// Real cover art for the sample catalogue, looked up by scripts/fetch-artwork.mjs.
// Placeholder until the lookup runs: every title uses its generated cover art.
import type { Artwork } from '../types';

export const ARTWORK_CHECKED = 'not yet';

export const ARTWORK: Record<string, Artwork> = {};
