'use client';
import { useEffect, useState } from 'react';
import { CATS, CK, INTERESTS, NSLOTS, PT, TN } from '@/core/vocab';
import { addDays, daysTo, hm12, nowMin, today, toggle, toMin, uid } from '@/core/util';
import { KIND_LABELS } from '@/core/engine';
import type { Plan } from '@/core/state';
import type { Cat } from '@/data/types';
import { act, getUI, setUI, useAppState, useEngine, useUI, type PlanDraft } from '../store';
import { navigate, useLocation } from '../router';
import { Icon } from '../Icon';
import { Back, Chip, Empty, Header, Li } from '../bits';
import { simulate, toggleDone, toggleSave } from '../actions';
import { say } from '../toasts';

export function Day({ seg }: { seg: 'today' | 'plans' }) {
  const ds = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <>
      <Header t="My Day" s={ds} />
      <div className="seg" role="tablist" aria-label="My Day">
        {([['today', 'Today', '/day'], ['plans', 'My Plans', '/day/plans']] as const).map(([k, l, to]) => (
          <button key={k} role="tab" aria-selected={seg === k} className={seg === k ? 'on' : ''} onClick={() => navigate(to, { replace: true, keepScroll: true })}>{l}</button>
        ))}
      </div>
      {seg === 'today' ? <Today /> : <Plans />}
    </>
  );
}

function Today() {
  const S = useAppState();
  const E = useEngine();
  useUI(); // re-render each minute (the "now" marker)
  const p = S.day?.p || {};
  const nm = nowMin();
  const sl = E.slots();
  const nextId = (sl.find((s) => s.on && toMin(s.time) + 40 >= nm) || { id: '' }).id;
  return (
    <>
      <div className="panel" style={{ marginTop: 14, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ flex: 1, minWidth: 200 }}>
          <b>Smart notifications</b><br />
          <span className="note-s">{S.notif.slots.length ? `On for ${S.notif.slots.map((k) => NSLOTS.find((n) => n[0] === k)![1].toLowerCase()).join(', ')} · ${S.notif.freq}` : 'All off'}</span>
        </span>
        <button className="btn sm pri" onClick={() => simulate()}><Icon n="bell" s={16} /> Preview next</button>
      </div>
      <div className="tl">
        {sl.map((s) => {
          const it = E.BY[p[s.id]];
          const [t, ap] = hm12(s.time).split(' ');
          return (
            <div key={s.id} className={`slot ${s.on ? '' : 'off'}`}>
              <div className={`tm ${s.id === nextId ? 'now' : ''}`}>{t}<br /><small>{ap}</small><small>{s.label}</small></div>
              <div>
                {s.on
                  ? (it ? <Li r={{ it, why: E.slotWhy(s, it) }} /> : <div className="note-s">Nothing in the sample catalogue fits this slot.</div>)
                  : <div className="note-s">Suggestions off for this slot.</div>}
                <div className="acts">
                  {s.on && it && (
                    <>
                      <button className={`btn sm ghost ${E.isDone(it.id) ? 'on' : ''}`} aria-pressed={E.isDone(it.id)} onClick={() => toggleDone(it.id)}><Icon n="check" s={16} /> {E.isDone(it.id) ? 'Done' : 'Mark done'}</button>
                      <button className="btn sm ghost" onClick={() => toggleSave(it.id)}><Icon n="bookmark" s={16} /> {E.isSaved(it.id) ? 'Saved' : 'Save'}</button>
                      <button className="btn sm ghost" aria-label={`New pick for ${s.label}`} onClick={() => regen(s.id)}><Icon n="refresh" s={16} /> New pick</button>
                      <button className="btn sm ghost" aria-label={`Preview the ${s.label} notification`} onClick={() => simulate(s.id)}><Icon n="bell" s={16} /></button>
                    </>
                  )}
                  <button className="btn sm ghost" onClick={() => toggleSlot(s.id)}>{s.on ? 'Turn off' : 'Turn on'}</button>
                </div>
                {s.on && E.driving() && (s.kind === 'commute' || s.kind === 'home') && <p className="note-s" style={{ margin: '6px 0 0' }}>Driving mode: audio only, starts with one tap.</p>}
              </div>
            </div>
          );
        })}
      </div>
      <button className="btn ghost full" style={{ marginTop: 16 }} onClick={() => navigate('/routine')}><Icon n="clock" s={18} /> Edit routine and timings</button>
    </>
  );
}

function regen(id: string) {
  let ok = true;
  act((S, E) => {
    E.dayPicks();
    S.day!.seed[id] = uid();
    const used = Object.values(S.day!.p);
    const sl = S.routine!.find((s) => s.id === id)!;
    const r = E.slotRec(sl, used, S.day!.seed[id]);
    if (r) S.day!.p[id] = r.it.id; else ok = false;
  });
  if (!ok) say('No other options in the sample catalogue for this slot.');
}
const toggleSlot = (id: string) => act((S) => { const sl = S.routine!.find((s) => s.id === id)!; sl.on = !sl.on; });

const QUICK: [string, string][] = [['trip', 'Trip to Japan'], ['interview', 'Preparing for a marketing interview'], ['release', 'Avengers: Doomsday release'], ['skill', 'Learning personal finance'], ['job', 'Starting a new job']];
const QUICK_TAGS: Record<string, string[]> = { trip: ['japan'], interview: ['marketing'], release: ['mcu'], skill: ['finance'], job: [] };
const draftFor = (type: string, name: string): PlanDraft => ({ name, type, desc: '', date: addDays(type === 'release' ? 10 : 30), tags: QUICK_TAGS[type] || [], fmts: [], prep: 30, notify: true });

function Plans() {
  const S = useAppState();
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '20px 0 8px' }}>
        <h2>Upcoming plans</h2>
        <button className="btn sm pri" onClick={() => { setUI({ draft: null }); navigate('/plans/new'); }}><Icon n="plus" s={16} /> New plan</button>
      </div>
      {S.plans.length
        ? S.plans.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).map((pl) => {
          const dn = pl.items.filter((id) => pl.done.includes(id)).length, dt = daysTo(pl.date);
          return (
            <button key={pl.id} className="panel" style={{ display: 'block', width: '100%', marginBottom: 10, textAlign: 'left' }} onClick={() => navigate(`/plans/${pl.id}`)}>
              <span className="note-s">{PT[pl.type]?.l || 'Plan'} · {dt > 0 ? `in ${dt} day${dt > 1 ? 's' : ''}` : dt === 0 ? 'today' : 'passed'}</span>
              <b style={{ display: 'block', fontSize: 18, margin: '2px 0 8px' }}>{pl.name}</b>
              <span className="bar"><i style={{ width: `${pl.items.length ? (dn / pl.items.length) * 100 : 0}%` }} /></span>
              <span className="note-s">{dn}/{pl.items.length} done</span>
            </button>
          );
        })
        : <Empty title="No plans yet">Add a trip, an interview, a new skill or a movie release and we&apos;ll build a preparation timeline.</Empty>}
      <p className="lab">Quick starts</p>
      <div className="chips">{QUICK.map(([t, n]) => <Chip key={t} onClick={() => { setUI({ draft: draftFor(t, n) }); navigate('/plans/new'); }}>{n}</Chip>)}</div>
    </>
  );
}

export function Routine() {
  const S = useAppState();
  const E = useEngine();
  const setSlot = (id: string, k: 'label' | 'time' | 'kind', v: string) => act((s) => {
    const sl = s.routine!.find((x) => x.id === id)!;
    sl[k] = v;
    if (k !== 'label' && s.day) delete s.day.p[id];
  });
  return (
    <>
      <Back to="/day" />
      <h1 style={{ fontSize: 28 }}>Your routine</h1>
      <p className="ss">Each slot gets its own pick in My Day and can trigger a notification.</p>
      {E.slots().map((s) => (
        <div key={s.id} className="panel" style={{ marginBottom: 10 }}>
          <div className="f2">
            <label className="f"><span>Label</span><input value={s.label} maxLength={30} onChange={(e) => setSlot(s.id, 'label', e.target.value)} /></label>
            <label className="f"><span>Time</span><input type="time" value={s.time} onChange={(e) => setSlot(s.id, 'time', e.target.value)} /></label>
          </div>
          <div className="f2">
            <label className="f" style={{ margin: 0 }}><span>Type of moment</span>
              <select value={s.kind} onChange={(e) => setSlot(s.id, 'kind', e.target.value)}>{KIND_LABELS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            </label>
            <div style={{ display: 'flex', gap: 6, alignItems: 'end' }}>
              <button className="btn sm ghost" aria-pressed={s.on} onClick={() => toggleSlot(s.id)}>{s.on ? 'On' : 'Off'}</button>
              <button className="btn sm ghost dng" aria-label={`Delete ${s.label}`} onClick={() => act((x) => { x.routine = x.routine!.filter((y) => y.id !== s.id); if (x.day) delete x.day.p[s.id]; })}><Icon n="trash" s={16} /></button>
            </div>
          </div>
        </div>
      ))}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button className="btn" onClick={() => act((x) => { x.routine!.push({ id: 'r' + uid(), label: 'New moment', time: '16:00', kind: 'focus', on: true }); })}><Icon n="plus" s={18} /> Add a moment</button>
        <button className="btn ghost" onClick={() => { act((x, E2) => { E2.buildRoutine(); }); say('Routine rebuilt from your lifestyle details'); }}>Rebuild from my lifestyle</button>
      </div>
      {S.routine && S.routine.length === 0 && <p className="note-s" style={{ marginTop: 10 }}>No moments yet — add one, or rebuild from your lifestyle.</p>}
    </>
  );
}

export function NewPlan() {
  const ui = useUI();
  const { query } = useLocation();
  useEffect(() => {
    if (!getUI().draft) {
      const type = query.get('type') || 'trip';
      setUI({ draft: query.get('type') ? draftFor(PT[type] ? type : 'custom', query.get('name') || '') : { name: '', type: 'trip', desc: '', date: addDays(30), tags: [], fmts: [], prep: 30, notify: true } });
    }
  }, [query]);
  const D = ui.draft;
  if (!D) return null;
  const set = (p: Partial<PlanDraft>) => setUI((u) => ({ draft: { ...u.draft!, ...p } }));
  const IT = [...INTERESTS, 'japan', 'mcu', 'f1', 'rome', 'ai'];
  return (
    <>
      <Back to="/day/plans" />
      <h1 style={{ fontSize: 28, marginBottom: 14 }}>New plan</h1>
      <form onSubmit={(e) => {
        e.preventDefault();
        const name = D.name.trim();
        if (!name || !D.date) return;
        let pl: Plan | null = null;
        act((S, E) => {
          pl = { id: uid(), ...D, name, done: [], gen: 0, items: [], allTags: [] };
          E.genPlan(pl);
          S.plans.push(pl);
        });
        setUI({ draft: null });
        const p = pl as unknown as Plan;
        navigate(`/plans/${p.id}`, { replace: true });
        say(p.items.length ? `Plan created with ${p.items.length} picks` : 'Plan created');
      }}>
        <label className="f"><span>Plan name</span><input name="name" required maxLength={60} value={D.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Trip to Japan" /></label>
        <div className="f2">
          <label className="f"><span>Type</span><select value={D.type} onChange={(e) => set({ type: e.target.value })}>{Object.entries(PT).map(([k, v]) => <option key={k} value={k}>{v.l}</option>)}</select></label>
          <label className="f"><span>Target date</span><input type="date" required value={D.date} min={today()} onChange={(e) => set({ date: e.target.value })} /></label>
        </div>
        <label className="f"><span>Description (optional)</span><textarea rows={2} maxLength={200} value={D.desc} onChange={(e) => set({ desc: e.target.value })} placeholder="What are you preparing for?" /></label>
        <p className="lab">Interests for this plan</p>
        <div className="chips">{IT.map((t) => <Chip key={t} on={D.tags.includes(t)} onClick={() => { const tags = D.tags.slice(); toggle(tags, t); set({ tags }); }}>{TN(t)}</Chip>)}</div>
        <p className="lab">Preferred formats (none = all)</p>
        <div className="chips">{CK.map((k: Cat) => <Chip key={k} on={D.fmts.includes(k)} onClick={() => { const fmts = D.fmts.slice(); toggle(fmts, k); set({ fmts }); }}>{CATS[k].n}</Chip>)}</div>
        <div className="f2" style={{ marginTop: 14 }}>
          <label className="f"><span>Time available per day</span><select value={D.prep} onChange={(e) => set({ prep: +e.target.value })}>{[10, 20, 30, 60, 90].map((m) => <option key={m} value={m}>{m} min</option>)}</select></label>
          <label className="f"><span>Reminders</span><select value={D.notify ? '1' : ''} onChange={(e) => set({ notify: !!e.target.value })}><option value="1">On</option><option value="">Off</option></select></label>
        </div>
        <button className="btn pri full" type="submit">Create plan and build collection</button>
      </form>
    </>
  );
}

export function PlanView({ id }: { id: string }) {
  const S = useAppState();
  const E = useEngine();
  const [confirm, setConfirm] = useState(false);
  const pl = S.plans.find((p) => p.id === id);
  if (!pl) return <><Back to="/day/plans" /><Empty title="Plan not found" /></>;
  const dt = daysTo(pl.date), dn = pl.items.filter((x) => pl.done.includes(x)).length;
  const need = E.planMinutesLeft(pl);
  const upd = (fn: (p: Plan) => void) => act((s) => { const p = s.plans.find((x) => x.id === id); if (p) fn(p); });
  return (
    <>
      <Back to="/day/plans" />
      <span className="note-s">{PT[pl.type]?.l || 'Plan'} · {new Date(pl.date + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
      <h1 style={{ fontSize: 30, margin: '4px 0' }}>{pl.name}</h1>
      {pl.desc && <p className="ss">{pl.desc}</p>}
      <div className="panel" style={{ margin: '12px 0', display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8, textAlign: 'center' }}>
        <span><b style={{ fontSize: 24, display: 'block' }}>{dt >= 0 ? dt : '—'}</b><span className="note-s">{dt >= 0 ? 'days to go' : 'passed'}</span></span>
        <span><b style={{ fontSize: 24, display: 'block' }}>{dn}/{pl.items.length}</b><span className="note-s">done</span></span>
        <span><b style={{ fontSize: 24, display: 'block' }}>{dt > 0 ? Math.ceil(need / dt) : Math.round(need)}</b><span className="note-s">min/day needed (you set {pl.prep})</span></span>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button className="btn sm" onClick={() => {
          if (pl.fixed) { say('This plan follows a journey, so its list stays fixed'); return; }
          act((s, E2) => { const p = s.plans.find((x) => x.id === id)!; p.gen = (p.gen || 0) + 1; E2.genPlan(p); });
          say('Collection regenerated');
        }}><Icon n="refresh" s={16} /> Regenerate</button>
        <button className={`btn sm ${pl.notify ? 'on' : ''}`} aria-pressed={pl.notify} onClick={() => upd((p) => { p.notify = !p.notify; })}><Icon n="bell" s={16} /> {pl.notify ? 'Reminders on' : 'Reminders off'}</button>
        <button className="btn sm" onClick={() => simulate(pl.id)}>Preview reminder</button>
        <button className="btn sm ghost dng" onClick={() => {
          if (!confirm) { setConfirm(true); return; }
          act((s) => { s.plans = s.plans.filter((p) => p.id !== id); });
          navigate('/day/plans', { replace: true });
        }}><Icon n="trash" s={16} /> {confirm ? 'Tap again to delete' : 'Delete'}</button>
      </div>
      {pl.items.length
        ? E.phases(pl).map(([l, ids]) => (
          <div key={l}>
            <p className="ph">{l}</p>
            {ids.filter((x) => E.BY[x]).map((x) => (
              <Li key={x} r={{ it: E.BY[x], why: E.BY[x].g.filter((t) => pl.allTags.includes(t)).map(TN).slice(0, 2).join(' · ') }}
                extra={<button className="x" aria-label={pl.done.includes(x) ? `Mark ${E.BY[x].t} not done` : `Mark ${E.BY[x].t} done`} aria-pressed={pl.done.includes(x)} onClick={() => upd((p) => { toggle(p.done, x); })}><Icon n={pl.done.includes(x) ? 'check' : 'plus'} s={18} /></button>} />
            ))}
          </div>
        ))
        : <Empty title="Nothing in the sample catalogue fits yet">Live content APIs would fill this. Try adding interests or formats to the plan.</Empty>}
    </>
  );
}
