// Test profiles and moments shared by the parity golden generator and the unit tests.
export const PROFILES = {
  blank: { stage: 'app', name: 'Test' },
  cinephile: {
    stage: 'app', name: 'Madhur', formats: ['movie', 'series', 'podcast', 'book', 'doc'],
    interests: ['marketing', 'psychology', 'business', 'space'], custom: ['Cricket'], genres: ['thriller', 'scifi', 'comedy', 'crime'],
    music: ['bollywood'], moods: ['relaxed'], langs: ['en', 'hi'], goals: ['gems', 'learn', 'entertainment'], fic: 'nonfiction',
    pubs: ['Stratechery'], fav: ['m1', 's3', 'p13'], subs: ['netflix', 'jiohotstar'],
    fb: { m2: 'love', s4: 'less', m5: 'no', d6: 'more', b1: 'done' }, done: ['b1', 'm11'], saved: ['m3'],
    life: { prof: 'Brand manager', wake: '07:00', cStart: '08:30', cMins: 35, mode: 'car', lunch: '13:00', home: '18:30', eve: '20:30', bed: '23:00', gym: '06:30', weekend: 'movies', learn: '', tripTo: '', tripDate: '' },
  },
  listener: {
    stage: 'app', name: 'Asha', formats: ['music', 'podcast', 'audiobook', 'article'], interests: ['history', 'travel', 'food', 'culture'],
    genres: [], music: ['sufi', 'lofi', 'indie'], moods: ['relaxed', 'focused'], langs: ['hi', 'pa', 'xx'], goals: ['relax', 'read', 'cultures'],
    pubs: ['Wait But Why'], subs: ['prime'], fav: ['mu1'],
    life: { prof: '', wake: '06:30', cStart: '09:00', cMins: 45, mode: 'metro', lunch: '13:30', home: '18:00', eve: '21:00', bed: '22:30', gym: '', weekend: 'reading', learn: '', tripTo: '', tripDate: '' },
  },
  noapps: { stage: 'app', name: 'Ravi', formats: ['movie', 'series', 'youtube'], genres: ['action', 'superhero', 'fantasy'], interests: ['technology', 'gaming'], subs: ['none'], langs: ['en'] },
};
// Local times (the app runs on IST; tests pin TZ=Asia/Kolkata).
export const MOMENTS = {
  tueLunch: '2026-12-08T13:30:00',
  friNight: '2026-12-11T22:30:00',
  satEvening: '2026-12-12T20:00:00',
  monCommute: '2026-12-14T08:40:00',
  laterDec: '2026-12-22T10:00:00',
};
export const REC_OPTS = [
  {}, { mood: 'happy' }, { mood: 'low', time: 30 }, { mood: 'thrilled', time: 120 }, { cats: ['movie'], n: 12 }, { cats: ['music', 'podcast', 'audiobook'], ctx: 'commute' },
  { tags: ['space'], why: 'Space!', n: 8 }, { tags: ['mcu', 'superhero'], strict: true }, { gem: 1 }, { recent: 1, n: 10 }, { classic: 1, n: 10 }, { lang: 'hi' },
  { mix: 2, n: 14 }, { noEmo: 1, mood: 'emotional' }, { cats: ['book', 'article'], ctx: 'bed', time: 30 }, { cats: ['series'], ex: ['s1', 's2'], seed: 'pick' },
];
export const PLANS = [
  { id: 'p1', name: 'Trip to Japan', type: 'trip', desc: '', date: '2027-01-09', tags: [], fmts: [], prep: 30, notify: true, done: [], gen: 0 },
  { id: 'p2', name: 'Preparing for a marketing interview', type: 'interview', desc: 'Brand manager role', date: '2026-12-20', tags: ['marketing'], fmts: ['book', 'podcast'], prep: 60, notify: true, done: [], gen: 1 },
  { id: 'p3', name: 'Learning personal finance', type: 'skill', desc: '', date: '2026-12-09', tags: ['finance'], fmts: [], prep: 20, notify: false, done: [], gen: 0 },
];
export const QUESTIONS = [
  'Suggest a movie that makes me believe in love again', 'Give me songs for a late-night drive', 'I have 20 minutes before sleeping. Suggest something interesting',
  'Recommend movies similar to Interstellar', 'Suggest books that can make me a better marketer', "I'm travelling to Japan next month. What should I watch and read?",
  'Help me understand the Marvel Cinematic Universe', 'I want to learn about Formula 1', 'Suggest something meaningful instead of scrolling Instagram',
  'Recommend underrated content based on my interests', 'a 30-minute podcast on psychology', 'Only Hindi content', 'what is in theatres, ticket prices?',
];
export const FOLLOW_UP_CHAIN = ['Recommend movies similar to Interstellar', 'Something shorter', 'Only Hindi content', 'Nothing too emotional', 'Recommend more like this'];
export const BUDGETS = [100, 150, 200, 250, 300, 400, 600];
// Explore searches and filter combinations (missing fields use the defaults).
export const EXPLORES = [
  {}, { q: 'interstellar' }, { q: 'japan' }, { q: 'MARKETING ' }, { cat: 'movie' }, { cat: 'movie', sort: 'rated' }, { cat: 'series', sort: 'new' },
  { cat: 'podcast', sort: 'short' }, { cat: 'book', sort: 'old' }, { tag: 'thriller' }, { lang: 'hi' }, { cat: 'movie', lang: 'hi', sort: 'rated' },
  { dur: 15 }, { dur: 45, cat: 'podcast' }, { dur: 120, tag: 'scifi', sort: 'rated' }, { cat: 'music', col: 'drive' }, { cat: 'music', col: 'nostalgic' },
  { cat: 'music', col: 'new' }, { cat: 'music', col: 'focus', lang: 'xx' }, { q: 'zzzz-no-match' }, { cat: 'doc', tag: 'space', dur: 15 },
];
