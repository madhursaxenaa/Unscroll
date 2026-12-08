// Looks up real cover art for the sample catalogue and writes src/data/sample/artwork.ts.
//   Books: Open Library covers (free, no key; https://openlibrary.org/dev/docs/api/covers)
//   Podcasts, music, audiobooks, and any films or series Apple carries: the iTunes Search API
//   (free, no key; artwork is shown to promote the title and links back to Apple).
// Only exact matches are kept: a title with no confident match keeps its generated cover art.
// YouTube topics and articles have no single official image, so they are skipped.
// Run: NODE_USE_ENV_PROXY=1 node scripts/fetch-artwork.mjs [--only=book]   (about 8 minutes: Apple allows ~20 lookups a minute)
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../src/data/sample/catalogue.ts', import.meta.url), 'utf8');
const RAW = vm.runInNewContext('(' + src.slice(src.indexOf('{', src.indexOf('export const RAW')), src.indexOf('\n};', src.indexOf('export const RAW')) + 2) + ')');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/\((unabridged|abridged|subtitled|dubbed|from [^)]*|feat[^)]*|original motion picture soundtrack)\)/g, '')
  .replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();
const people = (by) => by.split(/ · |,| & | and /).map((p) => p.replace(/narrated by.*|^TVF$/i, '').trim()).filter(Boolean);
const surnameHit = (by, artist) => people(by).some((p) => norm(artist || '').includes(norm(p.split(' ').pop())));
const big = (u) => u.replace(/\/\d+x\d+bb\.(jpg|png)$/, '/600x600bb.$1');

async function get(url) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'unscroll-catalogue-builder/1.0' } });
      if (r.status === 403 || r.status === 429) { await sleep(20000); continue; }
      if (r.ok) return await r.json();
    } catch { /* retry */ }
    await sleep(3000 * (i + 1));
  }
  return null;
}

async function itunes(term, country, media) {
  const d = await get(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&country=${country}&limit=25${media ? '&media=' + media : ''}`);
  await sleep(3300);
  return d?.results || [];
}

/** Find the Apple result that is exactly this title (and the right kind, creator and year). */
async function apple(row) {
  const [, t, by, y, , , , , , extra] = row;
  const c = row.cat;
  const want = norm(t);
  const ok = (r) => {
    const name = norm(r.trackName || r.collectionName || '').replace(/ season \d+$/, '');
    const yr = +(r.releaseDate || '').slice(0, 4);
    const film = r.kind === 'feature-movie' && name === want && Math.abs(yr - y) <= 1;
    const show = r.collectionType === 'TV Season' && name === want;
    if (c === 'movie') return film;
    if (c === 'series') return show;
    if (c === 'doc') return film || show;
    if (c === 'podcast') return r.kind === 'podcast' && name === want;
    if (c === 'music') return r.kind === 'song' && name === want && surnameHit(by, r.artistName);
    if (c === 'book') return r.kind === 'ebook' && (name === want || name.startsWith(want + ' ')) && surnameHit(by, r.artistName);
    if (c === 'audiobook') return r.wrapperType === 'audiobook' && name === want && surnameHit(by, r.artistName);
    return false;
  };
  const terms = c === 'music' || c === 'audiobook' || c === 'book' ? [`${t} ${people(by)[0]}`] : c === 'podcast' ? [t] : [t, `${t} ${people(by)[0] || ''}`.trim()];
  const countries = ['movie', 'series', 'doc', 'book'].includes(c) ? ['US'] : c === 'audiobook' ? ['US', 'IN'] : ['IN', 'US']; // India's store lists regional-language audiobook editions first
  const media = c === 'book' ? 'ebook' : ''; // Apple Books only answers when asked for books
  for (const country of countries)
    for (const term of terms) {
      const hit = (await itunes(term, country, media)).find(ok);
      if (hit?.artworkUrl100) {
        const link = hit.collectionViewUrl || hit.trackViewUrl || '';
        return { img: big(hit.artworkUrl100), src: 'Apple', link: link.split('?')[0], as: hit.trackName || hit.collectionName };
      }
    }
  void extra;
  return null;
}

/** Open Library: same title, same author, has a cover. */
async function openLibrary(row) {
  const [, t, by] = row;
  const author = people(by)[0];
  const d = await get(`https://openlibrary.org/search.json?title=${encodeURIComponent(t)}&author=${encodeURIComponent(author)}&limit=5&fields=key,title,author_name,cover_i`);
  await sleep(1200);
  const hit = (d?.docs || []).find((x) => x.cover_i && (norm(x.title) === norm(t) || norm(x.title).startsWith(norm(t) + ' ')) && (x.author_name || []).some((a) => surnameHit(by, a)));
  return hit ? { img: `https://covers.openlibrary.org/b/id/${hit.cover_i}-L.jpg`, src: 'Open Library', link: `https://openlibrary.org${hit.key}`, as: hit.title } : null;
}

// --only=book re-checks one category and keeps the earlier results for the rest
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7);
const prevSrc = fs.existsSync(new URL('../src/data/sample/artwork.ts', import.meta.url)) ? fs.readFileSync(new URL('../src/data/sample/artwork.ts', import.meta.url), 'utf8') : '';
const PREV = ONLY && prevSrc.includes('export const ARTWORK:') ? JSON.parse(prevSrc.slice(prevSrc.indexOf('=', prevSrc.indexOf('export const ARTWORK:')) + 1).trim().replace(/;\s*$/, '')) : {};
// Matches checked by eye and rejected, with the reason. These keep their generated art.
const REJECT = {
  a3: 'Apple only lists a Marathi edition of this audiobook; our entry is the English one',
};
const out = {}, missed = [];
const rows = Object.entries(RAW).flatMap(([cat, list]) => list.map((r) => Object.assign([...r], { cat })));
for (const row of rows) {
  if (row.cat === 'youtube' || row.cat === 'article') continue;
  if (ONLY && row.cat !== ONLY) { if (PREV[row[0]]) out[row[0]] = PREV[row[0]]; continue; }
  if (REJECT[row[0]]) { missed.push(`${row[0]} ${row[1]} (rejected: ${REJECT[row[0]]})`); continue; }
  // books: Apple Books loads from one fast server; Open Library (via archive.org) is the backup
  const found = row.cat === 'book' ? (await apple(row)) || (await openLibrary(row)) : await apple(row);
  if (found) out[row[0]] = found; else missed.push(`${row[0]} ${row[1]}`);
  process.stdout.write(`${found ? '✓' : '·'} ${row[0]} ${row[1]}${found ? ' ← ' + found.as : ''}\n`);
}

const checked = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const ts = `// Real cover art for the sample catalogue, looked up ${checked} by scripts/fetch-artwork.mjs.
// Only exact matches are kept. Titles not listed here keep their generated cover art.
// Generated file — re-run the script rather than editing by hand.
import type { Artwork } from '../types';

export const ARTWORK_CHECKED = ${JSON.stringify(checked)};

export const ARTWORK: Record<string, Artwork> = ${JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, { img: v.img, src: v.src, link: v.link }])), null, 1)};
`;
fs.writeFileSync(new URL('../src/data/sample/artwork.ts', import.meta.url), ts);
console.log(`\n${Object.keys(out).length} found, ${missed.length} kept on generated art:\n  ${missed.join('\n  ')}`);
