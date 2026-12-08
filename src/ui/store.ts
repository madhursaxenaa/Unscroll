'use client';
/* App state: the user's saved data (persisted to localStorage, same key as the prototype)
   plus a few in-memory UI settings. Every change goes through `act`, which:
   copies the data → applies the change → refreshes today's cached picks → saves → re-renders. */
import { useSyncExternalStore } from 'react';
import type { Catalogue, Cat } from '@/data/types';
import { STORAGE_KEY, blank, hydrate, type State } from '@/core/state';
import { createEngine, type Engine } from '@/core/engine';
import { today } from '@/core/util';

function createStore<T>(initial: T) {
  let value = initial;
  const subs = new Set<() => void>();
  return {
    get: () => value,
    set: (v: T) => { value = v; subs.forEach((f) => f()); },
    subscribe: (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; },
  };
}

/* ---------- catalogue (set once at boot by the ContentProvider) ---------- */
let catalogue: Catalogue | null = null;
export const setCatalogue = (c: Catalogue) => { catalogue = c; };
export const getCatalogue = () => {
  if (!catalogue) throw new Error('Catalogue not loaded yet');
  return catalogue;
};

/* ---------- persisted user data ---------- */
export let storageOK = true;
function load(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return hydrate(raw ? JSON.parse(raw) : null);
  } catch {
    storageOK = false;
    return blank();
  }
}
const appStore = createStore<State>(blank());
export function initState() { appStore.set(refresh(load())); }

function persist(S: State) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(S)); } catch { storageOK = false; }
}

/** Keep today's cached picks valid: routine, My Day picks, Daily Edit and the current Pick. */
function refresh(S: State): State {
  if (S.stage !== 'app' || !catalogue) return S;
  const E = createEngine(S, catalogue);
  if (!S.routine) E.buildRoutine();
  createEngine(S, catalogue).dayPicks();
  createEngine(S, catalogue).dailyEdit();
  createEngine(S, catalogue).ensurePick();
  return S;
}

/** Change the user's data. The function gets a fresh copy it may mutate, and the engine for it. */
export function act(fn: (S: State, E: Engine) => void, opts: { save?: boolean } = {}) {
  const S = structuredClone(appStore.get());
  fn(S, createEngine(S, getCatalogue()));
  refresh(S);
  if (opts.save !== false) persist(S);
  appStore.set(S);
}
/** Replace everything (import / delete). */
export function replaceState(S: State) {
  const s = refresh(S);
  persist(s);
  appStore.set(s);
}
export function wipeState() {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
  const s = blank();
  s.stage = 'welcome';
  appStore.set(s);
}
/** Re-check day-based caches (called when the date may have changed). */
export function revalidate() {
  const S = appStore.get();
  if (S.stage === 'app' && (S.pick?.date !== today() || S.day?.date !== today() || S.edit?.date !== today())) act(() => {});
}

export const useAppState = () => useSyncExternalStore(appStore.subscribe, appStore.get, appStore.get);
export const getState = () => appStore.get();

const engines = new WeakMap<State, Engine>();
/** The engine for the current state (read-only use in views). */
export function useEngine(): Engine {
  const S = useAppState();
  let E = engines.get(S);
  if (!E) { E = createEngine(S, getCatalogue()); engines.set(S, E); }
  return E;
}

/* ---------- in-memory UI settings (like the prototype's globals; not saved) ---------- */
export interface Explore { cat: 'all' | Cat; q: string; tag: string; lang: string; dur: number; sort: string; col: string }
export interface PlanDraft { name: string; type: string; desc: string; date: string; tags: string[]; fmts: Cat[]; prep: number; notify: boolean }
export interface UI {
  ex: Explore;
  libCat: string;
  sheet: { kind: 'item' | 'col'; id: string } | null;
  draft: PlanDraft | null;
  thinking: boolean;
  booting: boolean;
  /** bumps every minute so time-of-day views update */
  tick: number;
}
export const blankExplore = (cat: Explore['cat'] = 'all'): Explore => ({ cat, q: '', tag: '', lang: '', dur: 0, sort: 'fit', col: '' });
const uiStore = createStore<UI>({ ex: blankExplore(), libCat: 'all', sheet: null, draft: null, thinking: false, booting: false, tick: 0 });
export const useUI = () => useSyncExternalStore(uiStore.subscribe, uiStore.get, uiStore.get);
export const getUI = () => uiStore.get();
export function setUI(patch: Partial<UI> | ((u: UI) => Partial<UI>)) {
  const u = uiStore.get();
  uiStore.set({ ...u, ...(typeof patch === 'function' ? patch(u) : patch) });
}
