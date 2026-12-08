/* The SIMULATED Ask assistant: keyword rules over the sample catalogue, not an AI model.
   Phase 3 replaces this with the Claude API, grounded in the same catalogue. */
import type { Cat } from '@/data/types';
import type { AskOpts, ChatMsg } from './state';
import type { Engine } from './engine';
import { CATS, MOODN, LN, AUDIO, TN } from './vocab';
import { fmtT } from './util';

const ASYN: [RegExp, string][] = [
  [/market(ing|er)?|brand|advertis/, 'marketing'], [/\bai\b|artificial intelligence|machine learning/, 'ai'], [/formula ?1|\bf1\b|racing/, 'f1'],
  [/japan|tokyo|kyoto|japanese/, 'japan'], [/marvel|\bmcu\b|avengers|x-men|superhero/, 'mcu'], [/harry potter|hogwarts|wizard/, 'hp'],
  [/space|black hole|universe|relativity|cosmos|astronom/, 'space'], [/financ|money|invest/, 'finance'], [/histor/, 'history'], [/\brome\b|roman/, 'rome'],
  [/psycholog|human behaviou?r/, 'psychology'], [/startup|entrepreneur|founder/, 'entrepreneurship'], [/business/, 'business'], [/technolog|\btech\b/, 'technology'],
  [/food|cook/, 'food'], [/travel/, 'travel'], [/fitness|gym|workout/, 'fitness'], [/productiv/, 'productivity'], [/philosoph/, 'philosophy'], [/science/, 'science'],
  [/sport/, 'sports'], [/\bcars?\b|automobile/, 'automobiles'], [/thriller/, 'thriller'], [/comedy|funny/, 'comedy'], [/sci-?fi|science fiction/, 'scifi'],
  [/horror|scary/, 'horror'], [/crime/, 'crime'], [/romance|romantic/, 'romance'], [/sufi/, 'sufi'], [/punjabi/, 'punjabi'], [/jazz/, 'jazz'], [/lo-?fi/, 'lofi'], [/classical/, 'classical'],
];
const ACAT: [RegExp, Cat][] = [
  [/\bmovies?\b|\bfilms?\b|\bcinema\b/, 'movie'], [/\bseries\b|\bshows?\b|\bbinge\b|\bweb series\b/, 'series'], [/\bsongs?\b|\bmusic\b|\bplaylist\b/, 'music'],
  [/\bpodcasts?\b/, 'podcast'], [/\byoutube\b|\bvideos?\b/, 'youtube'], [/\bbooks?\b|\bnovels?\b|\bread\b/, 'book'], [/\barticles?\b|\bessays?\b|\bread\b/, 'article'],
  [/\baudiobooks?\b/, 'audiobook'], [/\bdocumentar/, 'doc'], [/\bwatch\b/, 'movie'], [/\bwatch\b/, 'series'], [/\bwatch\b/, 'doc'], [/\blisten\b/, 'podcast'], [/\blisten\b/, 'music'],
];
const AMOOD: [RegExp, string][] = [
  [/believe in love|romantic|in love|date night/, 'romantic'], [/\bsad\b|\blow\b|feeling down|rough day|cheer me/, 'low'], [/happy|feel.?good|uplift|fun\b/, 'happy'],
  [/relax|calm|unwind|chill/, 'relaxed'], [/motivat|inspir|pump/, 'motivated'], [/thrill|edge of|suspense|intense/, 'thrilled'], [/curious|interesting|mind.?blow|fascinat/, 'curious'],
  [/nostalg/, 'nostalgic'], [/adventur/, 'adventurous'], [/focus|study|deep work/, 'focused'], [/bored/, 'bored'], [/surprise/, 'surprise'], [/emotional|cry|moving/, 'emotional'],
];

export const ASK_EXAMPLES = [
  'Suggest a movie that makes me believe in love again', 'Give me songs for a late-night drive', 'I have 20 minutes before sleeping. Suggest something interesting',
  'Recommend movies similar to Interstellar', 'Suggest books that can make me a better marketer', "I'm travelling to Japan next month. What should I watch and read?",
  'Help me understand the Marvel Cinematic Universe', 'I want to learn about Formula 1', 'Suggest something meaningful instead of scrolling Instagram',
  'Recommend underrated content based on my interests',
];
export const FOLLOW_UPS = ['Something shorter', 'Something more underrated', 'Only Hindi content', 'Nothing too emotional', 'Something released recently', 'Recommend more like this'];

/** Turn a question (plus the previous answer's settings, for follow-ups) into recommendation options. */
export function parse(E: Engine, q: string, prev?: AskOpts) {
  const s = q.toLowerCase();
  const cats = [...new Set(ACAT.filter(([r]) => r.test(s)).map((x) => x[1]))];
  const tags = [...new Set(ASYN.filter(([r]) => r.test(s)).map((x) => x[1]))];
  const fu = !!prev && (/^(something|only|nothing|more|less|shorter|longer|newer|any|but|in hindi|in english|recommend more)/.test(s) || (s.split(/\s+/).length <= 4 && !cats.length && !tags.length));
  const o: AskOpts = fu ? { ...prev, ex: [...(prev!.ex || [])] } : {};
  const said: string[] = [];
  if (cats.length && !(fu && /more like this/.test(s))) { o.cats = cats; said.push(cats.map((c) => CATS[c].n.toLowerCase()).join(' and ')); }
  let like = null;
  const lm = s.match(/(?:similar to|like|such as)\s+(.+)/);
  if (lm && !/more like this/.test(s)) {
    const norm = (x: string) => ' ' + x.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
    const hay = norm(lm[1]);
    const cand = E.C.items.filter((i) => i.t.length > 3 && hay.includes(norm(i.t.split(' (')[0]))).sort((a, b) => b.t.length - a.t.length)[0];
    if (cand) {
      like = cand;
      o.tags = cand.g.filter((t) => !['drama', 'documentary', 'comedy'].includes(t));
      o.ex = [...(o.ex || []), cand.id];
      o.why = `Shares the feel of ${cand.t}`;
      said.push(`similar to ${cand.t}`);
    }
  }
  if (tags.some((t) => ['japan', 'rome', 'f1', 'mcu'].includes(t))) {
    for (const g of ['travel', 'history', 'sports', 'automobiles']) { const i = tags.indexOf(g); if (i >= 0) tags.splice(i, 1); }
  }
  if (!like && tags.length) {
    o.tags = fu && o.tags ? [...new Set([...o.tags, ...tags])] : tags;
    o.why = `Matches your ask about ${tags.map(TN).join(', ')}`;
    said.push('about ' + tags.map(TN).join(', '));
  }
  if (/more like this/.test(s) && prev && prev.first) {
    const f = E.BY[prev.first];
    o.tags = f.g.filter((t) => !['drama', 'documentary'].includes(t));
    o.why = `More like ${f.t}`;
    o.ex!.push(f.id);
    said.push(`more like ${f.t}`);
  }
  const md = AMOOD.find(([r]) => r.test(s));
  if (md && !/not too|nothing too|no /.test(s)) { o.mood = md[1]; said.push(`${MOODN[md[1]].toLowerCase()} mood`); }
  const tm = s.match(/(\d+(?:\.\d+)?)\s*(minutes?|mins?|hours?|hrs?)/);
  if (tm) { o.time = Math.round(+tm[1] * (/h/.test(tm[2]) ? 60 : 1)); said.push(`under ${fmtT(o.time)}`); }
  if (/shorter|quick|short\b/.test(s)) { o.time = o.time ? Math.max(5, Math.round(o.time * 0.6)) : 30; said.push(`shorter (under ${fmtT(o.time)})`); }
  if (/sleep|bed\b|bedtime/.test(s)) { o.ctx = 'bed'; o.cats = o.cats || ['book', 'article', 'music', 'audiobook']; said.push('calm, for before bed'); }
  else if (/drive|driving/.test(s)) { o.ctx = 'drive'; o.cats = (o.cats || AUDIO).filter((c) => AUDIO.includes(c)); if (!o.cats.length) o.cats = AUDIO; said.push('audio only for the drive'); }
  else if (/commute/.test(s)) { o.ctx = E.driving() ? 'drive' : 'commute'; o.cats = o.cats || (E.driving() ? AUDIO : ['podcast', 'audiobook', 'article']); said.push(`for your ${E.S.life.cMins}-minute commute`); }
  else if (/workout|gym|run\b/.test(s)) { o.ctx = 'workout'; o.cats = o.cats || ['music', 'podcast']; said.push('for your workout'); }
  const lg = ([['hindi', 'hi'], ['english', 'en'], ['japanese', 'ja'], ['punjabi', 'pa'], ['korean', 'ko'], ['tamil', 'ta']] as [string, string][]).find(([w]) => s.includes(w) && /only|in /.test(s));
  if (lg) { o.lang = lg[1]; said.push(`only in ${LN[lg[1]]}`); }
  if (/underrated|hidden|lesser.known|gem/.test(s)) { o.gem = 1; said.push('underrated'); }
  if (/recent|new\b|newer|latest|released recently/.test(s)) { o.recent = 1; said.push('recent'); }
  if (/(not too|nothing too|no|less) (emotional|sad|heavy)/.test(s)) { o.noEmo = 1; delete o.mood; said.push('nothing too emotional'); }
  if (/instagram|scroll|meaningful|instead of/.test(s)) { o.cats = o.cats || ['article', 'podcast', 'doc', 'youtube', 'book']; o.mood = o.mood || 'curious'; said.push('something worthwhile instead of a feed'); }
  if (/haven'?t (watched|seen|read)/.test(s)) said.push("nothing you've marked as done");
  return { o, said, fu };
}

/** Answer a question using the chat so far. Links are in-app routes: [route, label]. */
export function answer(E: Engine, q: string): Extract<ChatMsg, { r: 'a' }> {
  const prev = [...E.S.chat].reverse().find((m) => m.r === 'a' && m.o) as Extract<ChatMsg, { r: 'a' }> | undefined;
  const { o, said, fu } = parse(E, q, prev && prev.o);
  const s = q.toLowerCase();
  const r = E.recs({ ...o, n: 6, mix: o.cats ? null : 2, strict: true });
  const links: [string, string][] = [];
  const has = (t: string) => !!o.tags && o.tags.includes(t);
  if (has('japan')) {
    links.push(['/journeys/j5', 'Open journey: Explore Japanese Culture']);
    if (/trip|travel|going|visit/.test(s)) links.push(['/plans/new?type=trip&name=Trip%20to%20Japan', 'Add “Trip to Japan” to My Plans']);
  }
  if (has('mcu')) links.push(['/journeys/j2', 'Open journey: Prepare for Avengers: Doomsday']);
  if (has('hp')) links.push(['/journeys/j10', 'Open journey: Harry Potter Christmas Marathon']);
  if (/theat(re|er)|cinema|showtime|ticket|book(ing)? |maatrubhumi|eetha|ramayana|in halls/.test(s)) {
    links.push(['/cinema', 'In theatres now: run estimates and booking']);
    links.push(['/cinema?view=price', 'Ticket price tracker']);
  }
  if (/this week|new release|releas|new on (netflix|prime|ott)|what'?s new|coming soon/.test(s)) links.push(['/releases', "See what's new this week"]);
  if (has('f1')) links.push(['/journeys/j4', 'Open journey: Understand Formula 1']);
  if (has('marketing')) links.push(['/journeys/j3', 'Open journey: Become a Better Marketer']);
  if (has('ai')) links.push(['/journeys/j6', 'Open journey: Understand AI']);
  let t: string;
  if (!r.length) t = `I couldn't find anything in the sample catalogue for ${said.join(', ') || 'that'}${fu ? ' combined with your previous request' : ''}. A live catalogue (TMDB, Google Books, Podcast Index) would fill this gap — try loosening one condition.`;
  else if (!said.length) t = "I didn't catch a specific format, mood or topic, so here are your strongest matches right now. Try “a 30-minute podcast on psychology” or “a Hindi comedy”.";
  else t = `${fu ? 'Updated' : 'Got it'} — ${said.join(', ')}. Each pick says why it fits.`;
  return { r: 'a', t, ids: r.map((x) => x.it.id), why: Object.fromEntries(r.map((x) => [x.it.id, x.why])), o: { ...o, first: r[0]?.it.id }, links };
}

/** Chats saved by the prototype stored links like "journey:j5"; map them to app routes. */
export function legacyLink([a, label]: [string, string]): [string, string] {
  if (a.startsWith('/')) return [a, label];
  const [n, arg = ''] = a.split(/:(.*)/s);
  if (n === 'journey') return [`/journeys/${arg}`, label];
  if (n === 'newplan') {
    const [type, name = ''] = arg.split('|');
    return [`/plans/new?type=${encodeURIComponent(type)}&name=${encodeURIComponent(name)}`, label];
  }
  if (n === 'cinema') return [label === 'Ticket price tracker' ? '/cinema?view=price' : '/cinema', label];
  if (n === 'releases') return ['/releases', label];
  return ['/', label];
}
