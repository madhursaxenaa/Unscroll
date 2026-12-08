'use client';
import { useSyncExternalStore, type ReactNode } from 'react';

interface T { id: number; node: ReactNode }
let list: T[] = [];
let n = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

/** Show a small message card at the top of the screen. */
export function toast(node: ReactNode, ms = 3500) {
  const id = ++n;
  list = [...list, { id, node }];
  emit();
  setTimeout(() => dismiss(id), ms);
  return id;
}
export function dismiss(id: number) {
  list = list.filter((t) => t.id !== id);
  emit();
}
/** One-line confirmation. */
export const say = (m: string) => toast(<p style={{ margin: 0 }}>{m}</p>, 2600);

export function Toasts() {
  const items = useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => list, () => list);
  return (
    <div id="toasts" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className="toast" onClick={(e) => { if ((e.target as HTMLElement).closest('button,a')) setTimeout(() => dismiss(t.id), 50); }}>
          {t.node}
        </div>
      ))}
    </div>
  );
}
