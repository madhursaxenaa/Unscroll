'use client';
import { useState } from 'react';
import { CK, MOODS, MOODN, TIMES } from '@/core/vocab';
import { now, rnd, today, daysTo, cdTxt } from '@/core/util';
import type { Rec, RecOpts } from '@/core/engine';
import { weekendish } from '@/core/engine';
import { act, useAppState, useEngine, useUI } from '../store';
import { navigate } from '../router';
import { Icon } from '../Icon';
import { Header, Mini, Row, Tile, Li, Chip } from '../bits';
import { sendAsk } from './Ask';
import { blankExplore, setUI } from '../store';
import type { Cat } from '@/data/types';

export function MoodTimeChips() {
  const S = useAppState();
  return (
    <>
      <p className="lab">How are you feeling?</p>
      <div className="chips sc">{MOODS.map(([k, l]) => <Chip key={k} on={S.mood === k} onClick={() => act((s) => { s.mood = s.mood === k ? '' : k; })}>{l}</Chip>)}</div>
      <p className="lab">How much time do you have?</p>
      <div className="chips sc">{TIMES.map(([m, l]) => <Chip key={m} on={+S.time === m} onClick={() => act((s) => { s.time = +s.time === m ? 0 : m; })}>{l}</Chip>)}</div>
    </>
  );
}

/** "This Week & This Season": theatres, upcoming journeys and this week's OTT releases. */
function SeasonRow() {
  const S = useAppState();
  const E = useEngine();
  const C = E.C;
  const cards: [number, string, string, string, string][] = [
    [28, 'In theatres now', 'How long will it run?', `${listJoin(C.theatre.map((f) => f.sh))} — run estimates, booking links and a ticket-price tracker.`, '/cinema'],
  ];
  for (const j of C.journeys.filter((x) => x.date && daysTo(x.date) >= 0)) {
    const d = daysTo(j.date!);
    if (j.id === 'j2') cards.push([355, `Doomsday · ${cdTxt(d)}`, 'Get ready for Doomsday', `Binge the Marvel and X-Men films that set it up — ${j.ids.length} picks.`, '/journeys/j2']);
    else if (j.id === 'j10') {
      const hp = j.ids.reduce((t, id) => t + C.by[id].m, 0);
      cards.push([250, `Christmas · ${cdTxt(d)}`, 'Time for a Harry Potter marathon', `All ${j.ids.length} films, ${Math.floor(hp / 60)}h ${hp % 60}m — before the new series lands on JioHotstar on 25 Dec.`, '/journeys/j10']);
    } else cards.push([j.h, cdTxt(d), j.t, j.s, `/journeys/${j.id}`]);
  }
  const wk = C.releases.length;
  const inWeek = today() >= C.releasesWeek.from && today() <= C.releasesWeek.to;
  cards.push([200, inWeek ? 'This week' : 'Week of 7–13 Dec', E.hasApps() ? 'New on your apps this week' : 'New on OTT this week',
    E.hasApps()
      ? (E.noApps() ? "Nothing free this week — see what's new on paid apps." : `${C.releases.filter((r) => S.subs.includes(E.APPOF[r[3]])).length} new on ${S.subs.map((k) => E.APPN[k]).join(', ')} — out of ${wk} this week.`)
      : `${wk} new films and series on Netflix, Prime Video, JioHotstar and SonyLIV.`,
    '/releases']);
  return (
    <section className="sec">
      <div className="sh"><h2>This Week &amp; This Season</h2><button className="lnk" onClick={() => navigate('/releases')}>See all</button></div>
      <p className="ss">What&apos;s out, what&apos;s coming, and what to binge before it does.</p>
      <div className="row">
        {cards.map(([h, cd, t, s2, to]) => (
          <button key={to} className="evc" style={{ ['--h' as string]: h }} onClick={() => navigate(to)}>
            <span><span className="cd">{cd}</span><b>{t}</b><span className="note-s">{s2}</span></span>
            <span className="note-s" style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 10 }}>Open <Icon n="chev" s={16} /></span>
          </button>
        ))}
      </div>
    </section>
  );
}
const listJoin = (a: string[]) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0] || '');

function Skeleton() {
  return (
    <>
      <Header t="Curating…" s="Building your homepage" />
      <div className="sk" style={{ height: 220, marginTop: 16, borderRadius: 24 }} />
      {[1, 2, 3].map((k) => (
        <div key={k}>
          <div className="sk" style={{ height: 22, width: '50%', margin: '28px 0 12px' }} />
          <div style={{ display: 'flex', gap: 12 }}>{[1, 2, 3].map((x) => <div key={x} className="sk" style={{ width: 138, height: 200, flex: 'none' }} />)}</div>
        </div>
      ))}
    </>
  );
}

export function Home() {
  const S = useAppState();
  const E = useEngine();
  const ui = useUI();
  const [q, setQ] = useState('');
  if (ui.booting) return <Skeleton />;
  const BY = E.BY;
  const h = now().getHours();
  const g = h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const lines: Record<string, string> = { 'Good morning': "Let's make today interesting.", 'Good afternoon': "Got a moment? We've got something good.", 'Good evening': 'What are you in the mood for?', 'Still up': 'Something calm, maybe?' };
  const hero = E.heroCtx();
  const o: RecOpts = { mood: S.mood, time: S.time };
  const ed = (S.edit?.ids || []).filter((id) => BY[id]);
  const edDone = ed.filter(E.isDone).length;
  const used: string[] = [];
  const take = (list: Rec[], n = 10) => list.filter((r) => !used.includes(r.it.id)).slice(0, n);
  const top = take(E.recs({ ...o, mix: 2, n: 14 }));
  top.slice(0, 10).forEach((r) => used.push(r.it.id));
  const head = S.mood || S.time
    ? `Picked for ${[S.mood && MOODN[S.mood].toLowerCase(), S.time && TIMES.find((t) => t[0] == +S.time)?.[1]].filter(Boolean).join(' · ')}`
    : 'Recommended for You';
  const CR: [Cat, string][] = [['movie', S.mood ? 'Movies for Your Mood' : "Movies You'll Love"], ['series', 'Your Next Binge'], ['music', "Songs You'll Love"], ['podcast', 'Podcasts Worth Your Time'], ['article', 'Interesting Reads'], ['book', 'Books You Might Love'], ['youtube', 'YouTube Picks for You'], ['doc', 'Documentaries to Explore'], ['audiobook', 'Listen on the Go']];
  const order = CR.slice().sort((a, b) => (S.formats.includes(b[0]) ? 1 : 0) - (S.formats.includes(a[0]) ? 1 : 0));
  const cats = order.filter((c) => S.formats.includes(c[0]) || !S.formats.length);
  const seeAll = (c: Cat) => () => { setUI({ ex: blankExplore(c) }); navigate('/explore'); };
  const rows: React.ReactNode[] = [];
  cats.forEach(([c, l], i) => {
    rows.push(<Row key={c} title={l} list={take(E.recs({ ...o, cats: [c], n: 12 }))} more={seeAll(c)} />);
    if (i === 1) {
      const lk = E.liked().map((id) => BY[id]).filter(Boolean);
      if (lk.length) {
        const l0 = lk[Math.floor(rnd(today()) * lk.length)];
        rows.push(<Row key="because" title={`Because You Liked ${l0.t}`} list={take(E.recs({ ...o, tags: l0.g.filter((t) => !['drama', 'documentary'].includes(t)), ex: [l0.id], n: 10, why: `Shares themes with ${l0.t}` }))} />);
      }
    }
    if (i === 2) rows.push(<Row key="gems" title="Hidden Gems" list={take(E.recs({ ...o, gem: 1, only: (x) => !!x.gem, n: 10 }))} sub="Underrated picks that rarely surface on big platforms." />);
  });
  const other = CK.filter((c) => S.formats.length && !S.formats.includes(c));
  return (
    <>
      <Header t={`${g}, ${S.name}.`} s={lines[g]} />
      <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) { sendAsk(q); setQ(''); } }}>
        <span style={{ color: 'var(--mute)' }}><Icon n="spark" /></span>
        <input name="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tell us what you're in the mood for…" aria-label="Ask for recommendations" />
        <button type="submit" aria-label="Ask"><Icon n="send" s={18} /></button>
      </form>
      <button className="edit" onClick={() => navigate('/edit')}>
        <span className="st">{ed.slice(0, 4).map((id) => <Mini key={id} it={BY[id]} />)}</span>
        <span style={{ flex: 1, textAlign: 'left' }}><b style={{ display: 'block' }}>Your Daily Edit</b><span className="note-s">{ed.length} picks for today · {edDone}/{ed.length} done</span></span>
        <Icon n="chev" />
      </button>
      <button className="decide" onClick={() => navigate('/pick')}>
        <Icon n="dice" s={28} />
        <span style={{ flex: 1 }}><b>Can&apos;t decide? Get one pick</b><span>One suggestion. Don&apos;t like it? Tap for another.</span></span>
        <Icon n="chev" />
      </button>
      <SeasonRow />
      <section className="hero">
        <h2>{hero.t}</h2>
        <p className="hs">{hero.s}</p>
        {hero.r.length
          ? <div className="hgrid"><Tile r={hero.r[0]} sh="wide" /><div className="hside">{hero.r.slice(1).map((r) => <Li key={r.it.id} r={r} />)}</div></div>
          : <p className="note-s">Nothing fits this moment in the sample catalogue.</p>}
        {hero.act && <button className="btn sm ghost" style={{ marginTop: 12 }} onClick={() => navigate(`/plans/${hero.arg}`)}>Open plan</button>}
      </section>
      <MoodTimeChips />
      <Row title={head} list={top.slice(0, 10)} sub={S.mood || S.time ? 'Updates as you change mood or time.' : ''} />
      {rows}
      {weekendish() && <Row title="Your Weekend, Curated" list={take(E.recs({ cats: ['movie', 'series', 'doc'], ctx: 'weekend', mood: S.mood, n: 10, seed: 'wk' }))} />}
      <Row title="Recent in Your Interests" list={take(E.recs({ ...o, recent: 1, only: (x) => x.y >= 2019, n: 10 }))} sub="Released 2019 or later. Live trending data needs catalogue APIs." />
      <Row title="Rediscover the Classics" list={take(E.recs({ ...o, classic: 1, only: (x) => x.y < 2005, n: 10 }))} />
      {other.length > 0 && <Row title="Something New to Explore" list={take(E.recs({ cats: other, mix: 2, n: 10, seed: 'new' }))} sub="From formats you didn't pick — in case they surprise you." />}
      <p className="note-s" style={{ margin: '28px 0 8px' }}>
        Sample catalogue of {E.C.items.length} real titles · durations approximate · availability links open search pages, not verified listings.
      </p>
    </>
  );
}
