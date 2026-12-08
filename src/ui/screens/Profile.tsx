'use client';
import { useEffect, useRef, useState } from 'react';
import { CATS, CK, GENRES, GOALS, LANGS, LN, MODES, MUSICG, TN } from '@/core/vocab';
import { blankLife, hydrate, looksLikeState } from '@/core/state';
import { hm12, now } from '@/core/util';
import { act, replaceState, useAppState, useEngine, wipeState } from '../store';
import { navigate } from '../router';
import { Icon } from '../Icon';
import { AppChips, Back, Empty, Li } from '../bits';
import { openItem, simulate, toggleDone } from '../actions';
import { NotifForm, TogChips } from './Pre';
import { say } from '../toasts';

export function Profile() {
  const S = useAppState();
  const E = useEngine();
  return (
    <>
      <Back to="/" />
      <div style={{ display: 'flex', gap: 14, alignItems: 'center', margin: '10px 0 18px' }}>
        <span className="ib av" style={{ width: 64, height: 64, fontSize: 26 }} aria-hidden="true">{(S.name || 'U')[0].toUpperCase()}</span>
        <span><h1 style={{ fontSize: 26 }}>{S.name}</h1><span className="note-s">{S.life.prof || 'Unscroll member'} · {E.persona()[0]}</span></span>
      </div>
      <div className="menu">
        {([['/dna', 'dna', 'Entertainment DNA'], ['/notifications', 'bell', 'Notification centre'], ['/settings', 'gear', 'Preferences and settings'], ['/routine', 'clock', 'Routine'], ['/privacy', 'shield', 'Privacy controls'], ['/about', 'info', 'About this version']] as const).map(([to, i, l]) => (
          <button key={to} onClick={() => navigate(to)}><Icon n={i} /><span>{l}</span><Icon n="chev" s={18} /></button>
        ))}
      </div>
    </>
  );
}

const reonboard = () => act((S) => { S.editing = true; S.stage = 'ob'; S.ob = 0; });
const clearFeedback = () => {
  act((S) => { S.fb = {}; S.done = []; S.recent = []; S.chat = []; S.notes = []; S.edit = null; S.day = null; });
  say('Feedback and history cleared');
};

function Bars({ arr }: { arr: [string, number][] }) {
  const m = Math.max(1, ...arr.map((x) => x[1]));
  return arr.length
    ? <div className="dna">{arr.map(([t, v]) => <div key={t} className="r"><span>{TN(t)}</span><span className="bar"><i style={{ width: `${(v / m) * 100}%` }} /></span><span className="note-s">{Math.round((v / m) * 100)}</span></div>)}</div>
    : <div className="dna"><p className="note-s">Nothing yet.</p></div>;
}

export function DNA() {
  const S = useAppState();
  const E = useEngine();
  const w = E.weights(), p = E.persona(), BY = E.BY;
  const fc: Record<string, number> = {};
  CK.forEach((c) => (fc[c] = S.formats.includes(c) ? 3 : 0));
  [...S.saved, ...S.done, ...E.liked()].forEach((id) => { if (BY[id]) fc[BY[id].c] += 1; });
  const fm = Math.max(1, ...Object.values(fc));
  const sorted = (f: (t: string) => boolean, n: number) => Object.entries(w).filter(([t, v]) => v > 0 && f(t)).sort((a, b) => b[1] - a[1]).slice(0, n);
  const gen = sorted((t) => GENRES.includes(t), 6);
  const int = sorted((t) => !GENRES.includes(t) && !MUSICG.includes(t), 8);
  const mus = sorted((t) => MUSICG.includes(t), 5);
  const creators = [...new Set(S.fav.map((id) => BY[id]).filter((i) => i && ['youtube', 'podcast', 'music', 'book'].includes(i.c)).map((i) => i.by.split(' · ')[0]))];
  const fbn = Object.values(S.fb).length;
  return (
    <>
      <Back />
      <div className="persona">
        <span className="note-s">Entertainment DNA</span>
        <h2>{p[0]}</h2>
        <p style={{ margin: '6px 0 0', color: '#e4e4e7' }}>Built from {p[1]}, plus {fbn} piece{fbn === 1 ? '' : 's'} of feedback, {S.saved.length} saves and {S.done.length} completions. It changes as you use the app.</p>
      </div>
      <section className="sec"><h2>Formats</h2>
        <div className="dna" style={{ marginTop: 10 }}>
          {CK.filter((c) => fc[c] > 0).sort((a, b) => fc[b] - fc[a]).map((c) => <div key={c} className="r"><span>{CATS[c].n}</span><span className="bar"><i style={{ width: `${(fc[c] / fm) * 100}%` }} /></span><span className="note-s">{Math.round((fc[c] / fm) * 100)}</span></div>)}
          {!CK.some((c) => fc[c] > 0) && <p className="note-s">No formats chosen.</p>}
        </div>
      </section>
      <section className="sec"><h2>Interests</h2><div style={{ marginTop: 10 }}><Bars arr={int} /></div></section>
      <section className="sec"><h2>Film and series genres</h2><div style={{ marginTop: 10 }}><Bars arr={gen} /></div></section>
      <section className="sec"><h2>Music</h2><div style={{ marginTop: 10 }}><Bars arr={mus} /></div></section>
      <section className="sec"><h2>Languages</h2>
        <div className="chips" style={{ marginTop: 10 }}>{S.langs.map((l) => <span key={l} className="chip">{LN[l] || l}</span>)}</div>
        {creators.length > 0 && <><h2 style={{ marginTop: 22 }}>Creators and authors you follow</h2><div className="chips" style={{ marginTop: 10 }}>{creators.map((c) => <span key={c} className="chip">{c}</span>)}</div></>}
      </section>
      <section className="sec"><h2>Lifestyle</h2>
        <p className="note-s">
          {S.life.prof ? S.life.prof + ' · ' : ''}
          {S.life.mode === 'wfh' || !+S.life.cMins ? 'No commute' : `${S.life.cMins}-min commute (${(MODES.find((m) => m[0] === S.life.mode) || ['', ''])[1].toLowerCase()})`}
          {' · '}bed around {hm12(S.life.bed)}
          {S.goals.length ? ' · goals: ' + S.goals.map((g) => (GOALS.find((x) => x[0] === g) || ['', g])[1].toLowerCase()).join(', ') : ''}
        </p>
      </section>
      <div style={{ display: 'grid', gap: 10 }}>
        <button className="btn" onClick={reonboard}>Edit my preferences</button>
        <button className="btn ghost" onClick={clearFeedback}>Reset learned feedback</button>
        <button className="btn ghost dng" onClick={() => navigate('/privacy')}>Delete my profile</button>
      </div>
    </>
  );
}

export function Notifications() {
  const S = useAppState();
  const E = useEngine();
  useEffect(() => { act((s) => { s.seen = now().getTime(); }); }, []);
  return (
    <>
      <Back />
      <h1 style={{ fontSize: 28 }}>Notification centre</h1>
      <p><span className="simtag"><Icon n="info" s={14} /> Simulated previews — no real push notifications are sent</span></p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '12px 0' }}>
        <button className="btn sm pri" onClick={() => simulate()}><Icon n="bell" s={16} /> Preview next notification</button>
        <button className="btn sm ghost" onClick={() => navigate('/settings')}>Notification settings</button>
        {S.notes.length > 0 && <button className="btn sm ghost" onClick={() => act((s) => { s.notes = []; })}>Clear</button>}
      </div>
      {S.notes.length
        ? S.notes.slice().reverse().map((x) => (
          <div key={x.nid} className="panel" style={{ marginBottom: 10 }}>
            <span className="note-s">{new Date(x.at).toLocaleString('en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit' })} · {x.kind}{x.held ? ' · held by quiet hours' : ''}{x.over ? ' · over daily limit' : ''}{x.snz ? ' · snoozed' : ''}</span>
            <p style={{ margin: '4px 0 8px' }}>{x.text}</p>
            {E.BY[x.id] && <button className="btn sm" onClick={() => openItem(x.id)}>Open</button>}
          </div>
        ))
        : <Empty title="No notifications yet">Preview one to see how Unscroll nudges you at the right moment.</Empty>}
    </>
  );
}

export function Settings() {
  const S = useAppState();
  return (
    <>
      <Back />
      <h1 style={{ fontSize: 28, marginBottom: 14 }}>Preferences</h1>
      <label className="f"><span>Name</span><input maxLength={30} value={S.name} onChange={(e) => act((s) => { s.name = e.target.value; })} /></label>
      <p className="lab">Streaming apps you have</p><AppChips />
      <p className="lab">Notification moments</p><NotifForm />
      <p className="lab">Languages</p><TogChips f="langs" list={LANGS} />
      <p className="lab">Commute</p>
      <div className="f2">
        <label className="f"><span>Getting there</span>
          <select value={S.life.mode} onChange={(e) => act((s, E) => { s.life.mode = e.target.value; E.buildRoutine(); })}>{MODES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </label>
        <label className="f"><span>Minutes one way</span>
          <select value={+S.life.cMins} onChange={(e) => act((s, E) => { s.life.cMins = +e.target.value; E.buildRoutine(); })}>{[0, 15, 25, 35, 45, 60, 90].map((m) => <option key={m} value={m}>{m || 'None'}</option>)}</select>
        </label>
      </div>
      <button className="btn full" onClick={reonboard} style={{ marginTop: 8 }}><Icon n="refresh" s={18} /> Redo taste onboarding</button>
    </>
  );
}

export function Privacy() {
  const S = useAppState();
  const [confirm, setConfirm] = useState(false);
  const [importing, setImporting] = useState(false);
  const [text, setText] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const json = () => JSON.stringify(S, null, 2);
  const doImport = (raw: string) => {
    try {
      const data = JSON.parse(raw);
      if (!looksLikeState(data)) { say("That doesn't look like Unscroll data."); return; }
      const s = hydrate(data);
      if (s.stage !== 'app') s.stage = s.name && s.formats.length ? 'app' : 'welcome';
      replaceState(s);
      setImporting(false);
      setText('');
      say('Your data was imported');
      navigate('/', { replace: true });
    } catch { say("Couldn't read that — paste the full JSON export."); }
  };
  return (
    <>
      <Back />
      <h1 style={{ fontSize: 28 }}>Privacy controls</h1>
      <p className="ss">You stay in control. Right now everything lives only in this browser&apos;s local storage — no account server, no tracking, no data sent anywhere.</p>
      <div className="panel"><b>What&apos;s stored</b><p className="note-s" style={{ margin: '6px 0 0' }}>Your name and optional email, taste selections, optional lifestyle details (routine, commute, plans), saved items, feedback, completed items, chat history and simulated notifications. Unscroll never infers sensitive personal characteristics from what you like.</p></div>
      <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
        <button className="btn" onClick={async () => { try { await navigator.clipboard.writeText(json()); say('Your data was copied as JSON'); } catch { say('Copy was blocked by the browser'); } }}>Copy my data (JSON)</button>
        <button className="btn" onClick={() => {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([json()], { type: 'application/json' }));
          a.download = 'unscroll-data.json';
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000); // some browsers need the link a moment longer
        }}>Download my data (JSON file)</button>
        <button className="btn" onClick={() => setImporting(!importing)} aria-expanded={importing}>Import my data</button>
        {importing && (
          <div className="panel">
            <p className="note-s" style={{ marginTop: 0 }}>Bring in data exported from the Unscroll prototype or another browser. This replaces what&apos;s here.</p>
            <label className="f"><span>Paste the JSON</span><textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} /></label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn sm pri" onClick={() => doImport(text)} disabled={!text.trim()}>Import pasted data</button>
              <button className="btn sm" onClick={() => file.current?.click()}>Choose a file…</button>
              <input ref={file} type="file" accept="application/json,.json" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) doImport(await f.text()); }} />
            </div>
          </div>
        )}
        <button className="btn" onClick={clearFeedback}>Clear feedback and history</button>
        <button className="btn" onClick={() => { act((s, E) => { s.life = { ...blankLife(), cMins: 0, mode: 'wfh' }; E.buildRoutine(); }); say('Lifestyle details removed'); }}>Remove lifestyle details</button>
        <button className="btn dng" onClick={() => { if (!confirm) { setConfirm(true); return; } wipeState(); navigate('/', { replace: true }); }}>
          <Icon n="trash" s={18} /> {confirm ? 'Tap again to permanently delete everything' : 'Delete account and all data'}
        </button>
      </div>
    </>
  );
}

export function About() {
  const E = useEngine();
  const panels: [string, string][] = [
    ['Working', 'Onboarding, personalised homepage, one-tap Pick, mood and time filters, search and filters, nine content formats, content details and feedback, library and collections, My Day routine, My Plans with timelines, Content Journeys, Daily Edit, Entertainment DNA, privacy controls (export, import, delete) and local storage. Installable as an app.'],
    ['Simulated', 'The Ask assistant (keyword rules, not an AI model), notifications, reminders and price alerts (in-app previews only), sign-up (local only).'],
    ['Sample data', `${E.C.items.length} real titles chosen by hand. Durations and page counts are approximate. Movies, series and documentaries show IMDb user ratings checked on ${E.C.meta.ratingsChecked}. Streaming apps are tagged only for ${Object.keys(E.C.platformOf).length} titles with a stable home; everything else links to JustWatch. Releases and theatre data are a snapshot checked on ${E.C.meta.releasesChecked}. Ticket prices and run lengths are a labelled model. Cover art: ${E.C.items.filter((i) => i.img).length} titles show their real cover (books from Open Library, podcasts, music, audiobooks and some films from Apple), looked up ${E.C.meta.artworkChecked}; the rest use generated art until a licensed poster source is connected.`],
    ['Coming next', 'Live catalogue and posters for every film and series (TMDB and others), real availability for your apps, a real AI assistant, accounts with sync across devices, and real reminders.'],
  ];
  return (
    <>
      <Back />
      <h1 style={{ fontSize: 28, marginBottom: 10 }}>About this version</h1>
      {panels.map(([h, t]) => <div key={h} className="panel" style={{ marginBottom: 10 }}><b>{h}</b><p className="note-s" style={{ margin: '4px 0 0' }}>{t}</p></div>)}
    </>
  );
}

export function DailyEditView() {
  const S = useAppState();
  const E = useEngine();
  const ed = (S.edit?.ids || []).filter((id) => E.BY[id]);
  const dn = ed.filter(E.isDone).length;
  return (
    <>
      <Back to="/" />
      <h1 style={{ fontSize: 30 }}>Your Daily Edit</h1>
      <p className="ss">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })} · a small, high-quality set — not every format, every day.</p>
      <div className="bar" style={{ margin: '10px 0' }}><i style={{ width: `${ed.length ? (dn / ed.length) * 100 : 0}%` }} /></div>
      <p className="note-s">{dn} of {ed.length} done</p>
      {ed.map((id) => {
        const r = E.score(E.BY[id], { all: 1 });
        return <Li key={id} r={{ it: E.BY[id], why: r?.why || '' }} extra={<button className="x" aria-label={E.isDone(id) ? `Mark ${E.BY[id].t} not done` : `Mark ${E.BY[id].t} done`} aria-pressed={E.isDone(id)} onClick={() => toggleDone(id)}><Icon n={E.isDone(id) ? 'check' : 'plus'} s={18} /></button>} />;
      })}
    </>
  );
}
