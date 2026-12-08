/* Fixed vocabulary: formats, interests, genres, moods, languages… ported from the prototype. */
import type { Cat } from '@/data/types';

export interface CatInfo {
  /** plural name */
  n: string;
  /** singular name */
  one: string;
  /** icon */
  i: string;
  /** art shape */
  sh: 'poster' | 'sq' | 'wide';
  /** "already …" label */
  done: string;
}
export const CATS: Record<Cat, CatInfo> = {
  movie: { n: 'Movies', one: 'Movie', i: 'film', sh: 'poster', done: 'Already watched' },
  series: { n: 'TV & Series', one: 'Series', i: 'tv', sh: 'poster', done: 'Already watched' },
  music: { n: 'Music', one: 'Song', i: 'music', sh: 'sq', done: 'Already listened' },
  podcast: { n: 'Podcasts', one: 'Podcast', i: 'mic', sh: 'sq', done: 'Already listened' },
  youtube: { n: 'YouTube', one: 'Video', i: 'play', sh: 'wide', done: 'Already watched' },
  book: { n: 'Books', one: 'Book', i: 'book', sh: 'poster', done: 'Already read' },
  article: { n: 'Articles', one: 'Article', i: 'article', sh: 'wide', done: 'Already read' },
  audiobook: { n: 'Audiobooks', one: 'Audiobook', i: 'headphones', sh: 'sq', done: 'Already listened' },
  doc: { n: 'Documentaries', one: 'Documentary', i: 'globe', sh: 'poster', done: 'Already watched' },
};
export const CK = Object.keys(CATS) as Cat[];

export const INTERESTS = [
  'technology', 'automobiles', 'business', 'marketing', 'entrepreneurship', 'finance', 'travel', 'history', 'science', 'space',
  'psychology', 'relationships', 'philosophy', 'gaming', 'photography', 'fitness', 'fashion', 'art', 'architecture', 'politics',
  'sports', 'food', 'culture', 'spirituality', 'personal development',
];
export const GENRES = ['action', 'adventure', 'romance', 'comedy', 'drama', 'thriller', 'mystery', 'horror', 'scifi', 'fantasy', 'crime', 'superhero', 'historical', 'documentary', 'psychological'];
export const MUSICG = ['bollywood', 'pop', 'rock', 'indie', 'hiphop', 'classical', 'jazz', 'sufi', 'electronic', 'punjabi', 'instrumental', 'lofi'];
const TAGNAME: Record<string, string> = {
  hp: 'Harry Potter', scifi: 'Science Fiction', psychological: 'Psychological Thriller', hiphop: 'Hip-Hop', lofi: 'Lo-fi', ai: 'AI',
  f1: 'Formula 1', mcu: 'Marvel', japan: 'Japan', rome: 'Ancient Rome', 'personal development': 'Personal Development', comfort: 'Feel-good',
};
/** Display name for a tag. */
export const TN = (t: string) => TAGNAME[t] || t.replace(/\b\w/g, (c) => c.toUpperCase());

export const MOODS: [string, string][] = [
  ['happy', 'Happy'], ['romantic', 'Romantic'], ['emotional', 'Emotional'], ['relaxed', 'Relaxed'], ['motivated', 'Motivated'], ['curious', 'Curious'],
  ['adventurous', 'Adventurous'], ['nostalgic', 'Nostalgic'], ['thrilled', 'Thrilled'], ['low', 'Feeling low'], ['bored', 'Bored'], ['focused', 'Focused'], ['surprise', 'Surprise me'],
];
export const MOODN: Record<string, string> = Object.fromEntries(MOODS);
export const MOODMAP: Record<string, string[]> = {
  happy: ['happy', 'comfort'], romantic: ['romantic'], emotional: ['emotional'], relaxed: ['relaxed', 'comfort'], motivated: ['motivated'], curious: ['curious'],
  adventurous: ['adventurous'], nostalgic: ['nostalgic'], thrilled: ['thrilled'], low: ['comfort', 'happy', 'relaxed'], bored: ['thrilled', 'adventurous', 'happy'], focused: ['focused', 'curious'],
};
export const TIMES: [number, string][] = [[5, '5 min'], [15, '15 min'], [30, '30 min'], [60, '1 hour'], [120, '2 hours'], [240, 'Entire evening']];
export const LANGS: [string, string][] = [
  ['en', 'English'], ['hi', 'Hindi'], ['pa', 'Punjabi'], ['ta', 'Tamil'], ['te', 'Telugu'], ['bn', 'Bengali'], ['mr', 'Marathi'], ['ur', 'Urdu'],
  ['ko', 'Korean'], ['ja', 'Japanese'], ['es', 'Spanish'], ['de', 'German'],
];
export const LN: Record<string, string> = Object.fromEntries(LANGS);
export const GOALS: [string, string][] = [
  ['entertainment', 'Find better entertainment'], ['gems', 'Discover hidden gems'], ['learn', 'Learn new things'], ['grow', 'Grow professionally'],
  ['read', 'Read more books'], ['cultures', 'Explore different cultures'], ['informed', 'Stay informed'], ['productivity', 'Improve productivity'],
  ['inspire', 'Find inspiration'], ['hobbies', 'Develop new hobbies'], ['relax', 'Relax and unwind'],
];
export const PUBS = ['Paul Graham essays', 'Wait But Why', 'The Atlantic', 'Stratechery', 'The Technium', 'NASA Science', 'Collaborative Fund'];
export const NSLOTS: [string, string][] = [
  ['morning', 'Morning'], ['commute', 'During commute'], ['lunch', 'Lunch break'], ['evening', 'Evening'], ['bedtime', 'Before bedtime'],
  ['weekends', 'Weekends'], ['events', 'Upcoming plans'], ['releases', 'New releases'],
];
export const MODES: [string, string][] = [['car', 'I drive'], ['metro', 'Metro / train'], ['bus', 'Bus'], ['cab', 'Cab (passenger)'], ['bike', 'Walk or cycle'], ['wfh', 'Work from home']];

export const AUDIO: Cat[] = ['music', 'podcast', 'audiobook'];
/** Formats you "consume" once — a favourite of these counts as already done. */
export const CONSUMED: Cat[] = ['movie', 'book', 'doc', 'audiobook', 'series', 'article'];

export const PICKCATS: [string, string, Cat[] | null][] = [
  ['watch', 'Watch', ['movie', 'series', 'doc', 'youtube']],
  ['listen', 'Listen', ['podcast', 'music', 'audiobook']],
  ['read', 'Read', ['book', 'article']],
  ['any', 'Anything', null],
];
export const PVERB: Record<string, string> = { watch: 'Where to watch', listen: 'Listen now', read: 'Start reading', any: 'Open it' };

export const MCOL: [string, string][] = [['drive', 'Late Night Drive'], ['workout', 'Workout Music'], ['nostalgic', 'Nostalgic Hits'], ['focus', 'Focus Music'], ['new', 'Discover New Artists']];

/** Plan types and the topics each implies. */
export const PT: Record<string, { l: string; tags: string[] }> = {
  trip: { l: 'Trip', tags: ['travel', 'culture', 'food'] },
  interview: { l: 'Interview prep', tags: ['business', 'personal development'] },
  job: { l: 'New job', tags: ['business', 'personal development', 'productivity'] },
  skill: { l: 'Learning a skill', tags: [] },
  release: { l: 'Movie release', tags: ['superhero', 'mcu'] },
  fitness: { l: 'Fitness journey', tags: ['fitness', 'sports'] },
  exam: { l: 'Exam prep', tags: ['productivity', 'focus'] },
  move: { l: 'Moving abroad', tags: ['travel', 'culture'] },
  custom: { l: 'Something else', tags: [] },
};

export const PLATFORM_COLOURS: Record<string, string> = {
  Netflix: '#e50914', 'Prime Video': '#1399ff', JioHotstar: '#1f3fae', SonyLIV: '#6b3fd6', ZEE5: '#8230c6', 'Apple TV+': '#555', 'In theatres': '#b8860b',
};

export const COLLECTION_IDEAS = ['Weekend Movies', 'Late Night Drive', 'Marketing Knowledge', 'Travel Preparation', 'Books to Read This Year', 'Marvel Watchlist', 'Interesting Documentaries'];
