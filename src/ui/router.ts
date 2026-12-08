'use client';
/* A tiny client-side router: each screen has its own address, and the browser's back button works. */
import { useSyncExternalStore } from 'react';

const subs = new Set<() => void>();
let depth = 0; // how many in-app steps we can go back
const snapshot = () => location.pathname + location.search;
const notify = () => subs.forEach((f) => f());

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', (e) => {
    depth = (e.state && e.state.depth) || 0;
    notify();
  });
}

export function navigate(to: string, opts: { replace?: boolean; keepScroll?: boolean } = {}) {
  if (to === snapshot()) return;
  if (opts.replace) history.replaceState({ depth }, '', to);
  else history.pushState({ depth: ++depth }, '', to);
  notify();
  if (!opts.keepScroll) window.scrollTo(0, 0);
}

/** Go back within the app if we can, otherwise to a sensible parent screen. */
export function goBack(fallback = '/') {
  if (depth > 0) history.back();
  else navigate(fallback, { replace: true });
}

export function useLocation() {
  const loc = useSyncExternalStore(
    (f) => { subs.add(f); return () => { subs.delete(f); }; },
    snapshot,
    () => '/',
  );
  const [path, query = ''] = loc.split('?');
  return { path: path.replace(/\/+$/, '') || '/', query: new URLSearchParams(query) };
}

/** Which tab a path belongs to (only main tab screens highlight the nav, as in the prototype). */
export const TAB_PATHS: Record<string, string> = { home: '/', explore: '/explore', pick: '/pick', ask: '/ask', day: '/day', lib: '/library' };
export function tabOf(path: string): string | null {
  if (path === '/') return 'home';
  if (path === '/explore') return 'explore';
  if (path === '/pick') return 'pick';
  if (path === '/ask') return 'ask';
  if (path === '/day' || path === '/day/plans') return 'day';
  if (path === '/library' || path.startsWith('/library/')) return 'lib';
  return null;
}

/** Parent screen for each sub-page, used by Back when there is no history (e.g. a shared link). */
export function parentOf(path: string): string {
  if (path.startsWith('/plans')) return '/day/plans';
  if (path.startsWith('/journeys/')) return '/journeys';
  if (['/dna', '/notifications', '/settings', '/privacy', '/about'].includes(path)) return '/profile';
  if (path.startsWith('/collections/')) return '/library/collections';
  return '/';
}
