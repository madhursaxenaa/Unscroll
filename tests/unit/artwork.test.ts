import { describe, it, expect } from 'vitest';
import { ARTWORK } from '@/data/sample/artwork';
import { CAT } from './helpers';

describe('real cover art', () => {
  const ids = new Set(CAT.items.map((i) => i.id));
  it('only covers titles that exist in the catalogue', () => {
    for (const id of Object.keys(ARTWORK)) expect(ids.has(id), id).toBe(true);
  });
  it('only uses sources whose terms allow showing the image, over https', () => {
    const hosts: Record<string, RegExp> = { Apple: /^https:\/\/is\d-ssl\.mzstatic\.com\//, 'Open Library': /^https:\/\/covers\.openlibrary\.org\/b\/id\/\d+-L\.jpg$/ };
    for (const [id, a] of Object.entries(ARTWORK)) expect(a.img, id).toMatch(hosts[a.src]);
  });
  it('never guesses for YouTube topics or articles', () => {
    for (const i of CAT.items) if (i.c === 'youtube' || i.c === 'article') expect(i.img, i.id).toBeUndefined();
  });
  it('credits every image', () => {
    for (const i of CAT.items) if (i.img) expect(i.imgSrc, i.id).toBeTruthy();
  });
});
