'use client';
/* The detail sheet (tap any title) and the "Add to collection" sheet. */
import { useEffect, useRef, useState } from 'react';
import type { Feedback } from '@/core/state';
import { CATS, CK, GENRES, LN, COLLECTION_IDEAS, TN } from '@/core/vocab';
import { dur, link, linkLabel } from '@/core/format';
import { toggle } from '@/core/util';
import { act, useAppState, useEngine, useUI } from './store';
import { Icon } from './Icon';
import { AppBadge, Art, Chip, Tile } from './bits';
import { closeSheet, feedback, openCollections, toggleSave } from './actions';
import { say } from './toasts';

function ItemDetail({ id }: { id: string }) {
  const S = useAppState();
  const E = useEngine();
  const it = E.BY[id];
  if (!it) return null;
  const r = E.score(it, { all: 1 });
  const f = S.fb[id];
  const sim = E.recs({ tags: it.g.filter((t) => !['drama', 'documentary'].includes(t)), cats: [it.c], ex: [id], n: 8, strict: true });
  const cross = E.recs({ tags: it.g.filter((t) => !GENRES.includes(t) || ['scifi', 'superhero'].includes(t)), cats: CK.filter((c) => c !== it.c), ex: [id], n: 8, mix: 2, strict: true });
  const fbb = (k: Feedback, i: string, l: string) => {
    const on = f === k || (k === 'done' && E.isDone(id));
    return <button className={`btn sm ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => feedback(id, k)}><Icon n={i} s={16} /> {l}</button>;
  };
  const metaBits = [CATS[it.c].one, it.y > 1000 ? it.y : 'c. ' + it.y, dur(it), it.l === 'xx' ? 'Instrumental' : LN[it.l]].concat(it.c === 'article' ? [it.pub || ''] : []);
  const poster = CATS[it.c].sh === 'poster';
  return (
    <>
      <div className="dhero">
        <span className={poster ? '' : 'sq'}><Art it={it} sh={poster ? 'poster' : 'sq'} /></span>
        <div>
          <h3 id="sheet-title">{it.t}</h3>
          <p className="meta">{it.by}</p>
          <p className="meta">{metaBits.join(' · ')}</p>
          <AppBadge it={it} />
          {it.r && <a className="imdb" href={`https://www.imdb.com/title/${it.imdb}/`} target="_blank" rel="noopener"><b>★ {it.r.toFixed(1)}</b><span>/10 IMDb</span></a>}
        </div>
      </div>
      {it.r && <p className="note-s" style={{ margin: '8px 0 0' }}>IMDb user rating as of {E.C.meta.ratingsChecked}. Ratings change over time.</p>}
      {it.imgSrc && <p className="note-s" style={{ margin: '4px 0 0' }}>Cover art: {it.imgLink ? <a href={it.imgLink} target="_blank" rel="noopener" style={{ textDecoration: 'underline' }}>{it.imgSrc}</a> : it.imgSrc}</p>}
      <p style={{ margin: '16px 0 0' }}>{it.d}</p>
      {r?.why && <div className="why"><b>Why this:</b> {r.why}{it.gem ? ' · hidden gem' : ''}</div>}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <a className="btn pri" href={link(it)} target="_blank" rel="noopener"><Icon n="ext" s={18} /> {linkLabel(it)}</a>
        <button className={`btn ${E.isSaved(id) ? 'on' : ''}`} aria-pressed={E.isSaved(id)} onClick={() => toggleSave(id)}><Icon n="bookmark" s={18} /> {E.isSaved(id) ? 'Saved' : 'Save for later'}</button>
        <button className="btn" onClick={() => openCollections(id)}><Icon n="plus" s={18} /> Add to collection</button>
      </div>
      <p className="lab">Tell us what you think</p>
      <div className="fbg">
        {fbb('love', 'heart', 'Love it')}{fbb('done', 'check', CATS[it.c].done)}{fbb('more', 'up', 'More like this')}{fbb('less', 'down', 'Less like this')}{fbb('no', 'ban', 'Not interested')}
      </div>
      <div className="chips">{it.g.map((t) => <span key={t} className="chip" style={{ minHeight: 32 }}>{TN(t)}</span>)}</div>
      {sim.length > 0 && <section className="sec"><h2>Similar {CATS[it.c].n.toLowerCase()}</h2><div className="row">{sim.map((x) => <Tile key={x.it.id} r={x} />)}</div></section>}
      {cross.length > 0 && <section className="sec"><h2>Go deeper in other formats</h2><div className="row">{cross.map((x) => <Tile key={x.it.id} r={x} />)}</div></section>}
      <p className="note-s">{it.url ? 'Opens the original source.' : 'Opens a search on the platform — availability in your region is not verified yet.'}</p>
    </>
  );
}

function CollectionPicker({ id }: { id: string }) {
  const S = useAppState();
  const E = useEngine();
  const [name, setName] = useState('');
  const it = E.BY[id];
  if (!it) return null;
  const cn = Object.keys(S.cols);
  const add = (n: string) => { act((s) => { s.cols[n] = s.cols[n] || []; if (!s.cols[n].includes(id)) s.cols[n].push(id); }); say(`Added to ${n}`); };
  return (
    <>
      <h3 id="sheet-title" style={{ fontSize: 24 }}>Add “{it.t}” to…</h3>
      <div style={{ margin: '12px 0' }}>
        {cn.length
          ? cn.map((n) => {
            const on = S.cols[n].includes(id);
            return (
              <button key={n} className="li" style={{ width: '100%' }} aria-pressed={on} onClick={() => { let added = false; act((s) => { added = toggle(s.cols[n], id); }); say(added ? `Added to ${n}` : `Removed from ${n}`); }}>
                <span className="lit" style={{ flex: 1, textAlign: 'left' }}><b>{n}</b><span>{S.cols[n].length} items</span></span>
                <Icon n={on ? 'check' : 'plus'} />
              </button>
            );
          })
          : <p className="note-s">No collections yet.</p>}
      </div>
      <form style={{ display: 'flex', gap: 8 }} onSubmit={(e) => { e.preventDefault(); const n = name.trim(); if (n) { add(n); setName(''); } }}>
        <input className="inp" maxLength={40} required value={name} onChange={(e) => setName(e.target.value)} placeholder="New collection name" aria-label="New collection name" />
        <button className="btn sm pri" type="submit">Create</button>
      </form>
      <div className="chips" style={{ marginTop: 12 }}>
        {COLLECTION_IDEAS.filter((n) => !S.cols[n]).map((n) => <Chip key={n} onClick={() => add(n)}>+ {n}</Chip>)}
      </div>
    </>
  );
}

export function Sheet() {
  const { sheet } = useUI();
  const box = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const opener = useRef<Element | null>(null);
  const open = !!sheet;
  useEffect(() => {
    if (open) {
      opener.current = opener.current || document.activeElement;
      document.body.style.overflow = 'hidden';
      closeBtn.current?.focus();
    } else {
      document.body.style.overflow = '';
      (opener.current as HTMLElement | null)?.focus?.();
      opener.current = null;
    }
  }, [open]);
  useEffect(() => { if (box.current) box.current.scrollTop = 0; }, [sheet?.id, sheet?.kind]);
  // keep keyboard focus inside the sheet
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab' || !box.current) return;
    const f = box.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,select,textarea');
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  return (
    <div id="sheet" className={open ? 'open' : ''} role="dialog" aria-modal="true" aria-labelledby="sheet-title" aria-hidden={!open} onKeyDown={onKeyDown}>
      <div className="scrim" onClick={closeSheet} />
      <div className="sbox" ref={box}>
        <div className="sgrab"><button ref={closeBtn} className="ib" onClick={closeSheet} aria-label="Close"><Icon n="x" /></button></div>
        {sheet?.kind === 'item' && <ItemDetail id={sheet.id} />}
        {sheet?.kind === 'col' && <CollectionPicker id={sheet.id} />}
      </div>
    </div>
  );
}
