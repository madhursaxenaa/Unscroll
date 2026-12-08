'use client';
/* Actions used across several screens (save, feedback, open a title, preview a notification…). */
import type { Feedback, Note } from '@/core/state';
import { toggle, hm12, rs } from '@/core/util';
import { act, getState, setUI, getCatalogue } from './store';
import { navigate } from './router';
import { toast, say } from './toasts';

export function openItem(id: string) {
  if (!getCatalogue().by[id]) return;
  act((S) => { S.recent = [id, ...S.recent.filter((x) => x !== id)].slice(0, 20); });
  setUI({ sheet: { kind: 'item', id } });
}
export const openCollections = (id: string) => setUI({ sheet: { kind: 'col', id } });
export const closeSheet = () => setUI({ sheet: null });

export function toggleSave(id: string) {
  let on = false;
  act((S) => { on = toggle(S.saved, id); });
  say(on ? 'Saved to your library' : 'Removed from your library');
}

const FB_MSG: Record<Feedback, string> = {
  love: 'Loved — your taste profile just updated', more: 'More like this, coming up', less: 'Got it — fewer like this',
  no: "Removed. We won't suggest it again", done: 'Marked as done',
};
export function feedback(id: string, k: Feedback) {
  act((S, E) => {
    if (S.fb[id] === k || (k === 'done' && E.isDone(id))) {
      delete S.fb[id];
      if (k === 'done') S.done = S.done.filter((x) => x !== id);
    } else {
      S.fb[id] = k;
      if (k === 'done' && !S.done.includes(id)) S.done.push(id);
    }
  });
  say(FB_MSG[k] || 'Updated');
  if (k === 'no') closeSheet();
}
export function toggleDone(id: string) {
  act((S, E) => {
    if (E.isDone(id)) {
      S.done = S.done.filter((x) => x !== id);
      if (S.fb[id] === 'done') delete S.fb[id];
    } else S.done.push(id);
  });
}

/** Preview the next notification (or one for a given slot / plan). */
export function simulate(ref?: string) {
  let res: { note?: Note; error?: string } = {};
  act((S, E) => { res = E.simulate(ref); });
  if (res.error === 'off') {
    toast(<><p>All notification moments are off. Turn some on in settings.</p><div className="ta"><button className="btn sm" onClick={() => navigate('/settings')}>Settings</button></div></>);
    return;
  }
  if (!res.note) { say('Nothing to recommend for that moment yet.'); return; }
  showNote(res.note);
}

function showNote(n: Note) {
  const S = getState();
  toast(
    <>
      <div className="th"><i>u</i> unscroll · {n.kind} <span className="simtag" style={{ marginLeft: 'auto' }}>Simulated preview</span></div>
      <p>{n.text}</p>
      {n.held && <p className="note-s" style={{ marginTop: -4 }}>Quiet hours: a real notification would wait until {hm12(n.heldTill)}.</p>}
      {n.over && <p className="note-s" style={{ marginTop: -4 }}>Over your {S.notif.freq} daily limit — would be suppressed in production.</p>}
      <div className="ta">
        <button className="btn sm pri" onClick={() => openItem(n.id)}>Open</button>
        <button className="btn sm" onClick={() => toggleSave(n.id)}>Save for later</button>
        <button className="btn sm" onClick={() => { act((S2) => { const x = S2.notes.find((y) => y.nid === n.nid); if (x) x.snz = 1; }); say('Snoozed — a real notification would return in 30 minutes'); }}>Snooze</button>
        <button className="btn sm" onClick={() => feedback(n.id, 'no')}>Not interested</button>
        <button className="btn sm" onClick={() => feedback(n.id, 'more')}>More like this</button>
      </div>
    </>,
    10000,
  );
}

export function setPriceAlert(id: string) {
  let on = false;
  const B = getState().budget;
  act((S) => { if (S.palert[id]) delete S.palert[id]; else { S.palert[id] = +S.budget; on = true; } });
  say(on ? `We'll alert you when tickets reach ${rs(B)} (simulated)` : 'Price alert removed');
}

export function toggleReminder(id: string) {
  let on = false;
  act((S) => { on = toggle(S.remind, id); });
  say(on ? "We'll remind you when it's out (simulated)" : 'Reminder removed');
}

/** Toggle one of the user's streaming apps ("none" clears the rest). */
export function toggleApp(k: string) {
  act((S, E) => {
    if (k === 'none') S.subs = E.noApps() ? [] : ['none'];
    else { S.subs = S.subs.filter((x) => x !== 'none'); toggle(S.subs, k); }
    S.relMine = true;
    if (S.pick) S.pick.cur = null;
  });
}
