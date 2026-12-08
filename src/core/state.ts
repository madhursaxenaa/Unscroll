/* The user's saved data. Same shape and storage key as the prototype (`unscroll.v1`),
   so a JSON export from the prototype can be imported as-is. */
import type { Cat } from '@/data/types';

export const STORAGE_KEY = 'unscroll.v1';

export interface Life {
  prof: string; wake: string; cStart: string; cMins: number; mode: string; lunch: string; home: string;
  eve: string; bed: string; gym: string; weekend: string; learn: string; tripTo: string; tripDate: string;
}
export interface NotifPrefs { slots: string[]; freq: 'light' | 'balanced' | 'frequent'; qFrom: string; qTo: string }
export interface Slot { id: string; label: string; time: string; kind: string; on: boolean }
export interface Plan {
  id: string; name: string; type: string; desc: string; date: string; tags: string[]; fmts: Cat[]; prep: number;
  notify: boolean; done: string[]; gen: number; items: string[]; allTags: string[]; fixed?: number; jid?: string;
}
export interface Note {
  nid: string; id: string; text: string; kind: string; at: number; held: boolean; heldTill: string; over: boolean; snz?: number;
}
export interface AskOpts {
  cats?: Cat[] | null; tags?: string[]; ex?: string[]; why?: string; mood?: string; time?: number; ctx?: string;
  lang?: string; gem?: number; recent?: number; noEmo?: number; first?: string;
}
export type ChatMsg =
  | { r: 'u'; t: string }
  | { r: 'a'; t: string; ids: string[]; why: Record<string, string>; o: AskOpts; links: [string, string][] };
export type Feedback = 'love' | 'more' | 'less' | 'no' | 'done';
export interface PickState { date: string; skip: string[]; cur: string | null; n: number; cat: string }

export interface State {
  v: 1;
  stage: 'splash' | 'welcome' | 'signup' | 'ob' | 'done' | 'app';
  name: string; email: string;
  formats: Cat[]; interests: string[]; custom: string[]; genres: string[]; music: string[]; moods: string[]; langs: string[];
  goals: string[]; fic: 'fiction' | 'nonfiction' | 'both'; habit: string; pubs: string[]; fav: string[];
  life: Life; notif: NotifPrefs;
  fb: Record<string, Feedback>; saved: string[]; done: string[]; recent: string[]; cols: Record<string, string[]>;
  plans: Plan[]; jSaved: string[]; jRem: string[]; notes: Note[]; seen: number;
  routine: Slot[] | null;
  day: { date: string; p: Record<string, string>; seed: Record<string, string> } | null;
  edit: { date: string; ids: string[] } | null;
  chat: ChatMsg[]; mood: string; time: number; tab: string; ob: number; editing: boolean; simI: number;
  pick: PickState | null; remind: string[]; city: string; budget: number; seats: number; palert: Record<string, number>;
  /** streaming apps the user has; ['none'] = none of them */
  subs: string[]; relMine: boolean;
}

export const blankLife = (): Life => ({
  prof: '', wake: '07:00', cStart: '08:30', cMins: 35, mode: 'car', lunch: '13:00', home: '18:30', eve: '20:30', bed: '23:00',
  gym: '', weekend: 'movies', learn: '', tripTo: '', tripDate: '',
});

export const blank = (): State => ({
  v: 1, stage: 'splash', name: '', email: '', formats: [], interests: [], custom: [], genres: [], music: [], moods: [], langs: ['en', 'hi'],
  goals: [], fic: 'both', habit: '', pubs: [], fav: [],
  life: blankLife(),
  notif: { slots: ['commute', 'lunch', 'evening', 'events'], freq: 'balanced', qFrom: '23:00', qTo: '07:00' },
  fb: {}, saved: [], done: [], recent: [], cols: {}, plans: [], jSaved: [], jRem: [], notes: [], seen: 0, routine: null, day: null, edit: null,
  chat: [], mood: '', time: 0, tab: 'home', ob: 0, editing: false, simI: 0, pick: null, remind: [], city: '', budget: 250, seats: 2, palert: {},
  subs: [], relMine: true,
});

/** Merge saved (possibly older or partial) data over a blank state, as the prototype did. */
export function hydrate(raw: unknown): State {
  const b = blank();
  if (!raw || typeof raw !== 'object') return b;
  const s = Object.assign(b, raw) as State;
  s.life = Object.assign(blankLife(), (raw as Partial<State>).life);
  s.notif = Object.assign(blank().notif, (raw as Partial<State>).notif);
  return s;
}

/** Basic check that pasted JSON looks like Unscroll data before importing it. */
export function looksLikeState(raw: unknown): raw is Partial<State> {
  return !!raw && typeof raw === 'object' && (raw as { v?: unknown }).v === 1 && Array.isArray((raw as { formats?: unknown }).formats);
}
