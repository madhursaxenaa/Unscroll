'use client';
import type { Journey, Item } from '@/data/types';
import { CATS, CK, LN, MCOL, TN } from '@/core/vocab';
import { daysTo, cdTxt, toggle, uid } from '@/core/util';
import type { Plan } from '@/core/state';
import { act, blankExplore, setUI, useAppState, useEngine, useUI, type Explore as Ex } from '../store';
import { navigate } from '../router';
import { Icon } from '../Icon';
import { Back, Chip, Empty, Header, Li, Tile } from '../bits';
import { toggleDone } from '../actions';
import { say } from '../toasts';
import type { Engine } from '@/core/engine';

const setEx = (p: Partial<Ex>) => setUI((u) => ({ ex: { ...u.ex, ...p } }));

export function JCard({ j, style }: { j: Journey; style?: React.CSSProperties }) {
  const E = useEngine();
  const d = j.ids.filter(E.isDone).length;
  return (
    <button className="jcard" style={{ ['--h' as string]: j.h, ...style }} onClick={() => navigate(`/journeys/${j.id}`)}>
      <span className="note-s" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Icon n="route" s={16} /> Journey · {j.ids.length} picks</span>
      <span><b style={{ display: 'block' }}>{j.t}</b><span>{j.s}</span></span>
      <span className="bar" style={{ marginTop: 10 }} role="progressbar" aria-label={`${d} of ${j.ids.length} done`} aria-valuenow={d} aria-valuemax={j.ids.length}><i style={{ width: `${(d / j.ids.length) * 100}%` }} /></span>
    </button>
  );
}

/** Explore search and filters — exported for tests. */
export function explorePool(E: Engine, EX: Ex): Item[] {
  let p = E.C.items.filter((i) => EX.cat === 'all' || i.c === EX.cat);
  const q = EX.q.trim().toLowerCase();
  if (q) p = p.filter((i) => (i.t + ' ' + i.by + ' ' + i.g.join(' ') + ' ' + i.d + ' ' + CATS[i.c].n).toLowerCase().includes(q));
  if (EX.cat === 'music' && EX.col) {
    const c = EX.col;
    p = p.filter((i) => (c === 'nostalgic' ? i.md.includes('nostalgic') : c === 'new' ? !E.S.fav.includes(i.id) && (i.gem || i.y >= 2016) : i.x.includes(c)));
  }
  return p;
}
export function exploreResults(E: Engine, EX: Ex) {
  let p = explorePool(E, EX);
  if (EX.tag) p = p.filter((i) => i.g.includes(EX.tag));
  if (EX.lang) p = p.filter((i) => i.l === EX.lang);
  if (+EX.dur) p = p.filter((i) => i.m <= +EX.dur);
  const r = p.map((i) => E.score(i, { all: 1 }) || { it: i, s: 0, why: '' });
  const so: Record<string, (a: typeof r[0], b: typeof r[0]) => number> = {
    rated: (a, b) => (b.it.r || 0) - (a.it.r || 0) || b.s - a.s, fit: (a, b) => b.s - a.s,
    short: (a, b) => a.it.m - b.it.m, new: (a, b) => b.it.y - a.it.y, old: (a, b) => a.it.y - b.it.y,
  };
  return r.sort(so[EX.sort] || so.fit);
}

function Filters() {
  const E = useEngine();
  const { ex: EX } = useUI();
  const p = E.C.items.filter((i) => EX.cat === 'all' || i.c === EX.cat);
  const tags = [...new Set(p.flatMap((i) => i.g))].sort();
  const langs = [...new Set(p.map((i) => i.l))].filter((l) => l !== 'xx');
  const sel = (k: 'tag' | 'lang' | 'dur' | 'sort', opts: [string | number, string][], l: string) => (
    <label className="f" style={{ margin: 0 }}>
      <span className="note-s">{l}</span>
      <select value={String(EX[k])} onChange={(e) => setEx({ [k]: k === 'dur' ? +e.target.value : e.target.value })}>
        {opts.map(([v, t]) => <option key={String(v)} value={String(v)}>{t}</option>)}
      </select>
    </label>
  );
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 10, margin: '16px 0' }}>
      {sel('tag', [['', 'Any genre or topic'], ...tags.map((t) => [t, TN(t)] as [string, string])], 'Genre / topic')}
      {sel('lang', [['', 'Any language'], ...langs.map((l) => [l, LN[l] || l] as [string, string])], 'Language')}
      {sel('dur', [[0, 'Any length'], [15, 'Under 15 min'], [45, 'Under 45 min'], [120, 'Under 2 hours']], 'Length')}
      {sel('sort', [['fit', 'Best for you'], ['rated', 'Highest rated (IMDb)'], ['short', 'Shortest first'], ['new', 'Newest first'], ['old', 'Oldest first']], 'Sort')}
    </div>
  );
}

export function Explore() {
  const E = useEngine();
  const { ex: EX } = useUI();
  const r = exploreResults(E, EX);
  return (
    <>
      <Header t="Explore" s="Every format, every interest." />
      <div className="search" style={{ marginTop: 10 }}>
        <Icon n="search" />
        <input id="exq" type="search" value={EX.q} onChange={(e) => setEx({ q: e.target.value })} placeholder="Search titles, creators, topics…" aria-label="Search catalogue" />
      </div>
      <div className="chips sc" style={{ marginTop: 14 }} role="group" aria-label="Category">
        {([['all', 'All'], ...CK.map((k) => [k, CATS[k].n])] as [Ex['cat'], string][]).map(([k, l]) => (
          <Chip key={k} on={EX.cat === k} onClick={() => setEx({ cat: k, tag: '', col: '' })}>{l}</Chip>
        ))}
      </div>
      {EX.cat === 'all' && !EX.q && (
        <section className="sec">
          <div className="sh"><h2>Content Journeys</h2><button className="lnk" onClick={() => navigate('/journeys')}>See all</button></div>
          <p className="ss">Films, books, podcasts and explainers around one subject.</p>
          <div className="row">{E.C.journeys.map((j) => <JCard key={j.id} j={j} />)}</div>
        </section>
      )}
      {EX.cat === 'music' && (
        <>
          <p className="lab">Collections</p>
          <div className="chips sc">{MCOL.map(([k, l]) => <Chip key={k} on={EX.col === k} onClick={() => setEx({ col: EX.col === k ? '' : k })}>{l}</Chip>)}</div>
        </>
      )}
      <Filters />
      {r.length ? (
        <>
          <p className="note-s" aria-live="polite">{r.length} result{r.length > 1 ? 's' : ''}</p>
          <div className="grid">{r.map((x) => <Tile key={x.it.id} r={x} sh={CATS[x.it.c].sh === 'wide' ? 'sq' : undefined} />)}</div>
        </>
      ) : (
        <>
          <Empty title="Nothing matches yet">Try fewer filters or another word. A live catalogue would widen results here.</Empty>
          <div style={{ textAlign: 'center' }}><button className="btn sm" onClick={() => setUI((u) => ({ ex: blankExplore(u.ex.cat) }))}>Clear filters</button></div>
        </>
      )}
    </>
  );
}

export function JourneyList() {
  const E = useEngine();
  return (
    <>
      <Back to="/explore" />
      <h1 style={{ fontSize: 28, marginBottom: 12 }}>Content Journeys</h1>
      <div className="grid">{E.C.journeys.map((j) => <JCard key={j.id} j={j} />)}</div>
    </>
  );
}

export function addJourneyToPlans(id: string) {
  let name = '';
  act((S, E) => {
    const j = E.C.journeyById[id];
    if (!j || S.plans.some((p) => p.jid === j.id)) return;
    const pl: Plan = {
      id: uid(), name: j.plan || j.t, type: j.id === 'j2' ? 'release' : 'custom', desc: j.s, date: j.date!, tags: [], fmts: [], prep: 60, notify: true,
      done: j.ids.filter(E.isDone), gen: 0, fixed: 1, jid: j.id, items: j.ids.slice(),
      allTags: [...new Set(j.ids.flatMap((x) => E.BY[x].g))].filter((t) => !['drama', 'documentary', 'adventure'].includes(t)),
    };
    S.plans.push(pl);
    name = pl.name;
  });
  if (name) say(`Added “${name}” to My Plans`);
}

export function JourneyView({ id }: { id: string }) {
  const S = useAppState();
  const E = useEngine();
  const j = E.C.journeyById[id];
  if (!j) return <><Back /><Empty title="Journey not found" /></>;
  const dn = j.ids.filter(E.isDone).length, sv = S.jSaved.includes(j.id), rm = S.jRem.includes(j.id);
  const dt = j.date ? daysTo(j.date) : 0;
  const pl = S.plans.find((p) => p.jid === j.id);
  const tm = E.journeyMinutesLeft(j.ids);
  return (
    <>
      <Back />
      <div className="jcard" style={{ ['--h' as string]: j.h, width: '100%', minHeight: 160 }}>
        <span className="note-s"><Icon n="route" s={16} /> Content Journey</span>
        <span><h1 style={{ fontSize: 26, display: 'block', lineHeight: 1.15 }}>{j.t}</h1><span>{j.s}</span></span>
        <span>
          <span className="bar" style={{ marginTop: 12 }}><i style={{ width: `${(dn / j.ids.length) * 100}%` }} /></span>
          <span className="note-s">{dn} of {j.ids.length} done</span>
        </span>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '14px 0' }}>
        <button className={`btn sm ${sv ? 'on' : ''}`} aria-pressed={sv} onClick={() => { let on = false; act((s) => { on = toggle(s.jSaved, j.id); }); say(on ? 'Journey saved to your library' : 'Journey removed'); }}>
          <Icon n="bookmark" s={16} /> {sv ? 'Saved' : 'Save journey'}
        </button>
        <button className={`btn sm ${rm ? 'on' : ''}`} aria-pressed={rm} onClick={() => { let on = false; act((s) => { on = toggle(s.jRem, j.id); }); say(on ? "Reminders on (simulated) — we'll nudge you with the next step" : 'Reminders off'); }}>
          <Icon n="bell" s={16} /> {rm ? 'Reminders on' : 'Remind me'}
        </button>
      </div>
      {j.date && (
        <div className="panel" style={{ marginBottom: 14, display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ flex: 1, minWidth: 200 }}>
            <b style={{ display: 'block', fontSize: 18 }}>{j.ev} · {cdTxt(dt)}</b>
            <span className="note-s">About {Math.round(tm / 60)} hours left{dt > 0 ? ` — roughly ${Math.ceil(tm / dt)} min a day to finish in time` : ''}.</span>
          </span>
          {pl
            ? <button className="btn sm" onClick={() => navigate(`/plans/${pl.id}`)}>Open in My Plans</button>
            : <button className="btn sm pri" onClick={() => addJourneyToPlans(j.id)}><Icon n="plus" s={16} /> Add to My Plans</button>}
        </div>
      )}
      {j.ids.map((x, i) => {
        const it = E.BY[x];
        return (
          <Li key={x} r={{ it, why: `Step ${i + 1} · ${CATS[it.c].one}` }}
            extra={<button className="x" onClick={() => toggleDone(x)} aria-label={E.isDone(x) ? `Mark ${it.t} not done` : `Mark ${it.t} done`} aria-pressed={E.isDone(x)}><Icon n={E.isDone(x) ? 'check' : 'plus'} s={18} /></button>} />
        );
      })}
    </>
  );
}
