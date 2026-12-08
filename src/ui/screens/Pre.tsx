'use client';
import { useState, type ReactNode } from 'react';
import type { Cat } from '@/data/types';
import { CATS, CK, INTERESTS, GENRES, MUSICG, LANGS, GOALS, PUBS, NSLOTS, MODES, TN } from '@/core/vocab';
import { toggle, daysTo, uid } from '@/core/util';
import type { State, Plan } from '@/core/state';
import { act, getState, setUI, storageOK, useAppState, useEngine, getCatalogue } from '../store';
import { navigate } from '../router';
import { Icon } from '../Icon';
import { Art, Chip, AppChips } from '../bits';
import { say } from '../toasts';

type ListKey = 'formats' | 'interests' | 'genres' | 'music' | 'moods' | 'langs' | 'goals' | 'pubs';
const tog = (f: ListKey, v: string) => act((S) => { toggle(S[f] as string[], v); });

export function TogChips({ f, list }: { f: ListKey; list: [string, string][] }) {
  const S = useAppState();
  return <div className="chips">{list.map(([k, l]) => <Chip key={k} on={(S[f] as string[]).includes(k)} onClick={() => tog(f, k)}>{l}</Chip>)}</div>;
}

function Picks({ ids }: { ids: string[] }) {
  const S = useAppState();
  const BY = getCatalogue().by;
  return (
    <div className="picks">
      {ids.map((id) => {
        const it = BY[id], on = S.fav.includes(id), poster = CATS[it.c].sh === 'poster';
        return (
          <button key={id} className={`pick ${on ? 'on' : ''}`} aria-pressed={on} aria-label={it.t} onClick={() => act((s) => { toggle(s.fav, id); })}>
            <span className={poster ? '' : 'sq'}><Art it={it} sh={poster ? 'poster' : 'sq'} /></span>
            <span className="tick"><Icon n="check" s={16} /></span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- lifestyle and notification forms (also used in Settings) ---------- */
type LifeKey = keyof State['life'];
const setLife = (k: LifeKey, v: string | number) => act((S) => { (S.life as unknown as Record<string, string | number>)[k] = v; });

export function LifeForm() {
  const S = useAppState(), L = S.life;
  const t = (k: LifeKey, l: string) => (
    <label className="f"><span>{l}</span><input type="time" value={String(L[k])} onChange={(e) => setLife(k, e.target.value)} /></label>
  );
  return (
    <>
      <label className="f"><span>Profession</span><input value={L.prof} onChange={(e) => setLife('prof', e.target.value)} placeholder="e.g. Brand manager" /></label>
      <div className="f2">{t('wake', 'Wake-up time')}{t('cStart', 'Leave for work')}</div>
      <div className="f2">
        <label className="f"><span>Commute (one way)</span>
          <select value={+L.cMins} onChange={(e) => setLife('cMins', +e.target.value)}>
            {[0, 15, 25, 35, 45, 60, 90].map((m) => <option key={m} value={m}>{m ? m + ' min' : 'No commute'}</option>)}
          </select>
        </label>
        <label className="f"><span>How you get there</span>
          <select value={L.mode} onChange={(e) => setLife('mode', e.target.value)}>{MODES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </label>
      </div>
      <div className="f2">{t('lunch', 'Lunch break')}{t('home', 'Head home')}</div>
      <div className="f2">{t('eve', 'Evening downtime')}{t('bed', 'Bedtime')}</div>
      <div className="f2">
        <label className="f"><span>Workout time (optional)</span><input type="time" value={L.gym} onChange={(e) => setLife('gym', e.target.value)} /></label>
        <label className="f"><span>Weekends usually</span>
          <select value={L.weekend} onChange={(e) => setLife('weekend', e.target.value)}>
            {[['movies', 'Movies and series'], ['outdoors', 'Out and about'], ['reading', 'Reading'], ['social', 'With friends'], ['mixed', 'A bit of everything']].map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
      </div>
      <label className="f"><span>Something you&apos;re learning</span><input value={L.learn} onChange={(e) => setLife('learn', e.target.value)} placeholder="e.g. Personal finance" /></label>
      <div className="f2">
        <label className="f"><span>Upcoming trip to</span><input value={L.tripTo} onChange={(e) => setLife('tripTo', e.target.value)} placeholder="e.g. Japan" /></label>
        <label className="f"><span>Leaving on</span><input type="date" value={L.tripDate} onChange={(e) => setLife('tripDate', e.target.value)} /></label>
      </div>
      {L.mode === 'car' && <p className="note-s"><Icon n="info" s={14} /> You drive — commute picks will be audio only, with one-tap starts.</p>}
    </>
  );
}

export function NotifForm() {
  const S = useAppState(), N = S.notif;
  return (
    <>
      <div className="chips">{NSLOTS.map(([k, l]) => <Chip key={k} on={N.slots.includes(k)} onClick={() => act((s) => { toggle(s.notif.slots, k); })}>{l}</Chip>)}</div>
      <div className="f2" style={{ marginTop: 16 }}>
        <label className="f"><span>How often</span>
          <select value={N.freq} onChange={(e) => act((s) => { s.notif.freq = e.target.value as State['notif']['freq']; })}>
            {[['light', 'Light — 1 a day'], ['balanced', 'Balanced — up to 3'], ['frequent', 'Frequent — up to 5']].map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label><span />
      </div>
      <div className="f2">
        <label className="f"><span>Quiet hours from</span><input type="time" value={N.qFrom} onChange={(e) => act((s) => { s.notif.qFrom = e.target.value; })} /></label>
        <label className="f"><span>until</span><input type="time" value={N.qTo} onChange={(e) => act((s) => { s.notif.qTo = e.target.value; })} /></label>
      </div>
    </>
  );
}

/* ---------- the 10 onboarding steps ---------- */
function CustomInterests() {
  const S = useAppState();
  const [v, setV] = useState('');
  return (
    <>
      <div className="chips" style={{ marginTop: 8 }}>
        {S.custom.map((t) => <Chip key={t} on onClick={() => act((s) => { s.custom = s.custom.filter((x) => x !== t); })}>{t} ×</Chip>)}
      </div>
      <form style={{ display: 'flex', gap: 8, marginTop: 12 }} onSubmit={(e) => {
        e.preventDefault();
        const c = v.trim();
        if (c) act((s) => { if (!s.custom.includes(c)) s.custom.push(c); });
        setV('');
      }}>
        <input className="inp" maxLength={30} value={v} onChange={(e) => setV(e.target.value)} placeholder="Add your own interest" aria-label="Add your own interest" />
        <button className="btn sm" type="submit"><Icon n="plus" s={18} /> Add</button>
      </form>
    </>
  );
}

function ReadingStep() {
  const S = useAppState();
  return (
    <>
      <div className="seg" role="group" aria-label="Fiction or non-fiction">
        {([['fiction', 'Fiction'], ['nonfiction', 'Non-fiction'], ['both', 'Both']] as const).map(([k, l]) => (
          <button key={k} className={S.fic === k ? 'on' : ''} aria-pressed={S.fic === k} onClick={() => act((s) => { s.fic = k; })}>{l}</button>
        ))}
      </div>
      <label className="f" style={{ marginTop: 14 }}><span>How often do you read?</span>
        <select value={S.habit} onChange={(e) => act((s) => { s.habit = e.target.value; })}>
          <option value="">Choose…</option>
          {['Daily', 'A few times a week', 'Occasionally', 'I want to start'].map((o) => <option key={o}>{o}</option>)}
        </select>
      </label>
      <p className="lab">Publications you enjoy</p>
      <TogChips f="pubs" list={PUBS.map((p) => [p, p])} />
      <p className="lab">Books you&apos;ve loved</p>
      <Picks ids={['b1', 'b2', 'b6', 'b7', 'b8', 'b9', 'b10', 'b13', 'b14', 'b15', 'b23', 'b25']} />
    </>
  );
}

function FormatCards() {
  const S = useAppState();
  return (
    <div className="fgrid">
      {CK.map((k: Cat) => (
        <button key={k} className={`fcard ${S.formats.includes(k) ? 'on' : ''}`} aria-pressed={S.formats.includes(k)} onClick={() => tog('formats', k)}>
          <Icon n={CATS[k].i} s={26} /><span>{CATS[k].n}</span>
        </button>
      ))}
    </div>
  );
}

const OB: { q: string; s: string; r: () => ReactNode }[] = [
  { q: 'What do you love consuming?', s: 'Pick as many as you like. You can change this any time.', r: () => <FormatCards /> },
  { q: 'What makes you curious?', s: 'Interests shape everything from articles to documentaries.', r: () => <><TogChips f="interests" list={INTERESTS.map((t) => [t, TN(t)])} /><CustomInterests /></> },
  {
    q: 'Movies and series', s: 'Which apps you have, your favourite genres, then any titles you already love.',
    r: () => (
      <>
        <p className="lab" style={{ marginTop: 0 }}>Streaming apps you pay for</p><AppChips />
        <p className="note-s" style={{ margin: '6px 0 4px' }}>We&apos;ll only pick things you can actually watch.</p>
        <p className="lab">Genres</p><TogChips f="genres" list={GENRES.map((t) => [t, TN(t)])} />
        <p className="lab">Titles you love</p>
        <Picks ids={['m1', 'm2', 'm4', 'm5', 'm6', 'm8', 'm11', 'm13', 'm15', 'm17', 'm24', 'm25', 's1', 's3', 's4', 's5', 's7', 's10']} />
      </>
    ),
  },
  {
    q: 'What do you listen to?', s: 'Genres, the moods you listen for, and a few favourites.',
    r: () => (
      <>
        <TogChips f="music" list={MUSICG.map((t) => [t, TN(t)])} />
        <p className="lab">Listening moods</p>
        <TogChips f="moods" list={[['relaxed', 'Relaxed'], ['focused', 'Focused'], ['motivated', 'Motivated'], ['romantic', 'Romantic'], ['nostalgic', 'Nostalgic'], ['happy', 'Happy']]} />
        <p className="lab">Songs you love</p>
        <Picks ids={['mu1', 'mu2', 'mu4', 'mu5', 'mu7', 'mu8', 'mu11', 'mu14', 'mu17', 'mu19', 'mu22', 'mu23']} />
      </>
    ),
  },
  {
    q: 'Creators and shows you follow', s: 'YouTube creators and podcasts. We use them to find more like them.',
    r: () => (
      <>
        <p className="lab">YouTube</p><Picks ids={['y1', 'y2', 'y3', 'y4', 'y5', 'y7', 'y9', 'y10', 'y11', 'y13']} />
        <p className="lab">Podcasts</p><Picks ids={['p1', 'p2', 'p4', 'p5', 'p8', 'p9', 'p10', 'p12', 'p13', 'p15', 'p16', 'p17']} />
      </>
    ),
  },
  { q: 'How do you read?', s: 'Books, articles and audiobooks.', r: () => <ReadingStep /> },
  { q: 'Which languages do you enjoy?', s: "We'll favour these. Instrumental music always counts.", r: () => <TogChips f="langs" list={LANGS} /> },
  { q: 'What would you like to discover more of?', s: 'Your goals tilt what we surface.', r: () => <TogChips f="goals" list={GOALS} /> },
  { q: 'Tell us about your day', s: 'Optional. It lets us time picks to your commute, lunch and evenings. Stays on this device.', r: () => <LifeForm /> },
  { q: 'When should we nudge you?', s: 'Notifications are simulated previews in this prototype.', r: () => <NotifForm /> },
];
export const OB_STEPS = OB.length;

function nextStep() {
  const S0 = getState();
  if (S0.ob < OB.length - 1) { act((s) => { s.ob++; }); window.scrollTo(0, 0); return; }
  // finished
  if (S0.editing) {
    act((s) => { s.editing = false; s.stage = 'app'; s.edit = null; s.day = null; });
    say('Preferences updated — recommendations refreshed.');
    return;
  }
  act((s) => { s.stage = 'done'; });
  window.scrollTo(0, 0);
}

function Onboarding() {
  const S = useAppState();
  const i = S.ob, st = OB[i];
  return (
    <>
      <div className="ob">
        <div className="obh">
          {i > 0 && <button className="ib" onClick={() => { act((s) => { s.ob = Math.max(0, s.ob - 1); }); window.scrollTo(0, 0); }} aria-label="Back"><Icon n="back" /></button>}
          <div className="bar" role="progressbar" aria-label="Onboarding progress" aria-valuemin={1} aria-valuenow={i + 1} aria-valuemax={OB.length}><i style={{ width: `${((i + 1) / OB.length) * 100}%` }} /></div>
          <span className="note-s">{i + 1}/{OB.length}</span>
        </div>
        <h1>{st.q}</h1>
        <p className="ss">{st.s}</p>
        {st.r()}
      </div>
      <div className="obf"><div>
        <button className="btn ghost" onClick={nextStep}>Skip</button>
        <button className="btn pri" style={{ flex: 1 }} onClick={nextStep}>{i === OB.length - 1 ? 'Finish' : 'Continue'}</button>
      </div></div>
    </>
  );
}

function Done() {
  const S = useAppState();
  const E = useEngine();
  const p = E.persona();
  const top = Object.entries(E.weights()).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const finish = () => {
    act((s, E2) => {
      E2.buildRoutine();
      if (s.life.tripTo && s.life.tripDate && daysTo(s.life.tripDate) >= 0 && !s.plans.length) {
        const pl: Plan = { id: uid(), name: `Trip to ${s.life.tripTo}`, type: 'trip', desc: '', date: s.life.tripDate, tags: [], fmts: [], prep: 30, notify: true, done: [], gen: 0, items: [], allTags: [] };
        E2.genPlan(pl);
        s.plans.push(pl);
      }
      s.stage = 'app'; s.tab = 'home'; s.edit = null;
    });
    navigate('/', { replace: true });
    setUI({ booting: true });
    setTimeout(() => setUI({ booting: false }), 700);
  };
  return (
    <div className="pre">
      <div className="logo">u</div>
      <h1 style={{ fontSize: 'clamp(34px,9vw,54px)', margin: '24px 0 8px', lineHeight: 1.05 }}>Your world, curated.</h1>
      <p style={{ color: 'var(--mute)', margin: '0 0 22px' }}>Your Entertainment DNA and Lifestyle Profile are ready, {S.name}.</p>
      <div className="persona" style={{ width: 'min(460px,100%)', textAlign: 'left' }}>
        <span className="note-s">Your content personality</span>
        <h2>{p[0]}</h2>
        <p className="note-s" style={{ color: '#e4e4e7' }}>Based on your selections: {p[1]}.</p>
        <div className="chips" style={{ marginTop: 10 }}>
          {top.length ? top.map(([t]) => <span key={t} className="chip">{TN(t)}</span>) : <span className="note-s">Add interests later to sharpen this.</span>}
        </div>
      </div>
      <button className="btn pri" style={{ marginTop: 24, minWidth: 260 }} onClick={finish}>Show me my homepage</button>
    </div>
  );
}

function Signup() {
  const S = useAppState();
  const [name, setName] = useState(S.name);
  const [email, setEmail] = useState(S.email);
  return (
    <div className="pre">
      <form style={{ width: 'min(400px,100%)', textAlign: 'left' }} onSubmit={(e) => {
        e.preventDefault();
        const n = name.trim().slice(0, 30);
        if (!n) return;
        act((s) => { s.name = n; s.email = email.trim(); s.stage = 'ob'; s.ob = 0; });
      }}>
        <h1 style={{ fontSize: 32, marginBottom: 6 }}>Create your account</h1>
        <p className="ss" style={{ marginBottom: 22 }}>Sign-up is simulated in this prototype — nothing is sent anywhere.</p>
        <label className="f"><span>What should we call you?</span><input name="name" required maxLength={30} autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your first name" /></label>
        <label className="f"><span>Email (optional)</span><input name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
        <button className="btn pri full" type="submit">Continue</button>
        <button className="btn ghost full" type="button" onClick={() => act((s) => { s.stage = 'welcome'; })} style={{ marginTop: 10 }}>Back</button>
      </form>
    </div>
  );
}

export function Pre() {
  const S = useAppState();
  switch (S.stage) {
    case 'splash':
      return <div className="pre"><div className="logo">u</div><p className="wm" style={{ fontSize: 34, margin: '22px 0 0' }}>unscroll<b>.</b></p><p style={{ color: 'var(--mute)', margin: '4px 0 0' }}>Your Life. Curated.</p></div>;
    case 'welcome':
      return (
        <div className="pre">
          <div className="logo">u</div>
          <h1 className="wm" style={{ fontSize: 'clamp(44px,12vw,72px)', margin: '26px 0 4px' }}>unscroll<b>.</b></h1>
          <p style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>Your Life. Curated.</p>
          <p style={{ color: 'var(--mute)', maxWidth: 440, margin: '14px auto 26px' }}>The world has endless content. Unscroll learns what you love and how you live, then helps you find what matters — across films, music, podcasts, books and more.</p>
          <div style={{ display: 'grid', gap: 10, width: 'min(360px,100%)' }}>
            <button className="btn pri full" onClick={() => act((s) => { s.stage = 'signup'; })}>Get started</button>
            <button className="btn ghost full" onClick={() => {
              if (S.name && S.formats.length) act((s) => { s.stage = 'app'; });
              else say('No account on this device yet — sign-up is local in this prototype.');
            }}>I already have an account</button>
          </div>
          <p className="note-s" style={{ marginTop: 18 }}>Prototype · all data stays in this browser</p>
          {!storageOK && <div className="err">This browser is blocking local storage, so your choices won&apos;t survive a refresh.</div>}
        </div>
      );
    case 'signup': return <Signup />;
    case 'ob': return <Onboarding />;
    case 'done': return <Done />;
  }
  return null;
}
