'use client';
import { CATS, MOODS, PICKCATS, PVERB, TIMES } from '@/core/vocab';
import { dur, link } from '@/core/format';
import { act, useAppState, useEngine } from '../store';
import { Icon } from '../Icon';
import { Art, AppBadge, AppChips, Chip, Empty, Header } from '../bits';
import { openItem, toggleSave } from '../actions';
import { say } from '../toasts';

/** "Not this — show me another": skip the current pick for today and choose again. */
export const pickNext = () => act((S, E) => {
  const P = E.pickState();
  if (P.cur && !P.skip.includes(P.cur)) P.skip.push(P.cur);
  E.nextPick();
});
/** "Seen it": mark done and move on. */
export function pickSeen() {
  act((S, E) => {
    const P = E.pickState(), id = P.cur;
    if (id) { if (!S.done.includes(id)) S.done.push(id); S.fb[id] = 'done'; }
    E.nextPick();
  });
  say("Marked as seen — here's another");
}

export function Pick() {
  const S = useAppState();
  const E = useEngine();
  const P = S.pick!;
  const pool = E.pickPool();
  const cur = pool.find((r) => r.it.id === P.cur);
  const tune = (
    <>
      <p className="lab" style={{ marginTop: 22 }}>Streaming apps you have</p>
      <AppChips />
      <p className="lab">Tune the pick · mood</p>
      <div className="chips sc">{MOODS.map(([k, l]) => <Chip key={k} on={S.mood === k} onClick={() => act((s) => { s.mood = s.mood === k ? '' : k; })}>{l}</Chip>)}</div>
      <p className="lab">Time you have</p>
      <div className="chips sc">{TIMES.map(([m, l]) => <Chip key={m} on={+S.time === m} onClick={() => act((s) => { s.time = +s.time === m ? 0 : m; })}>{l}</Chip>)}</div>
    </>
  );
  const head = (
    <>
      <Header t="Just tell me what to watch" s="One pick. Not for you? Get another. No scrolling." />
      <div className="seg" role="tablist" aria-label="What kind of pick" style={{ marginTop: 14 }}>
        {PICKCATS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={P.cat === k} className={P.cat === k ? 'on' : ''} onClick={() => act((s, E2) => { const p = E2.pickState(); p.cat = k; p.cur = null; })}>{l}</button>
        ))}
      </div>
    </>
  );
  if (!cur)
    return (
      <>
        {head}{tune}
        <div style={{ marginTop: 18 }}>
          <Empty title="That's every pick that fits right now">You&apos;ve passed on {P.skip.length} today. Change the mood or time, or start the shortlist again.</Empty>
        </div>
        <div style={{ textAlign: 'center' }}>
          <button className="btn pri" onClick={() => act((s, E2) => { const p = E2.pickState(); p.skip = []; p.cur = null; })}><Icon n="refresh" s={18} /> Start again</button>
        </div>
      </>
    );
  const it = cur.it, left = pool.length - 1, poster = CATS[it.c].sh === 'poster';
  return (
    <>
      {head}
      <article className="pick" aria-live="polite" aria-label={`Pick: ${it.t}`} key={it.id}>
        <div className="pa"><Art it={it} sh={poster ? 'poster' : 'sq'} /></div>
        <div>
          <span className="note-s">Pick #{P.n} · {CATS[it.c].one}{it.y > 1000 ? ' · ' + it.y : ''} · {dur(it)}</span>
          <h2>{it.t}</h2>
          <span className="note-s">{it.c === 'article' ? it.pub : it.by}</span>
          <AppBadge it={it} />
          {it.r && <div><a className="imdb" href={`https://www.imdb.com/title/${it.imdb}/`} target="_blank" rel="noopener">IMDb <b>{it.r.toFixed(1)}</b>/10</a></div>}
        </div>
        <div className="pb">
          <p style={{ margin: '12px 0 0' }}>{it.d}</p>
          <div className="why"><Icon n="spark" s={16} /> <b>Why this:</b> {cur.why}</div>
          <div className="pbtns">
            <a className="btn pri big" href={link(it)} target="_blank" rel="noopener"><Icon n="play" s={18} /> {PVERB[P.cat]}</a>
            <button className="btn" onClick={pickNext} style={{ gridColumn: '1/-1' }}>Not this — show me another</button>
            <button className="btn ghost" onClick={pickSeen}>Seen it</button>
            <button className={`btn ghost ${E.isSaved(it.id) ? 'on' : ''}`} aria-pressed={E.isSaved(it.id)} onClick={() => toggleSave(it.id)}>{E.isSaved(it.id) ? 'Saved' : 'Save for later'}</button>
          </div>
          <p className="note-s" style={{ marginTop: 12 }}>
            {left} more in today&apos;s shortlist{P.skip.length ? ` · ${P.skip.length} passed` : ''}. Passed picks come back tomorrow.{' '}
            <button className="lnk" onClick={() => openItem(it.id)} style={{ display: 'inline', padding: 0 }}>More details</button>
          </p>
        </div>
      </article>
      {tune}
    </>
  );
}
