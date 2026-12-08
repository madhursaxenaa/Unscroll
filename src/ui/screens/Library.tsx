'use client';
import { useState } from 'react';
import { CATS } from '@/core/vocab';
import { act, setUI, useAppState, useEngine, useUI } from '../store';
import { navigate } from '../router';
import { Icon } from '../Icon';
import { Back, Chip, Empty, Header, Li } from '../bits';
import { toggleSave } from '../actions';
import { JCard } from './Explore';
import { say } from '../toasts';

const SEGS: [string, string][] = [['saved', 'Saved'], ['collections', 'Collections'], ['journeys', 'Journeys'], ['done', 'Completed'], ['recent', 'Recent']];

export function Library({ seg }: { seg: string }) {
  const S = useAppState();
  const E = useEngine();
  const ui = useUI();
  const [name, setName] = useState('');
  const BY = E.BY;
  let body: React.ReactNode = null;
  if (seg === 'saved') {
    const items = S.saved.map((id) => BY[id]).filter(Boolean).filter((i) => ui.libCat === 'all' || i.c === ui.libCat);
    const cs = [...new Set(S.saved.map((id) => BY[id]?.c).filter(Boolean))];
    body = (
      <>
        <div className="chips sc" style={{ marginTop: 14 }}>
          <Chip on={ui.libCat === 'all'} onClick={() => setUI({ libCat: 'all' })}>All</Chip>
          {cs.map((c) => <Chip key={c} on={ui.libCat === c} onClick={() => setUI({ libCat: c })}>{CATS[c].n}</Chip>)}
        </div>
        {items.length
          ? <div style={{ marginTop: 10 }}>{items.map((i) => <Li key={i.id} r={i} extra={<button className="x" onClick={() => toggleSave(i.id)} aria-label={`Remove ${i.t}`}><Icon n="x" s={18} /></button>} />)}</div>
          : <Empty title={`Nothing saved${ui.libCat !== 'all' ? ' here' : ''} yet`}>Tap Save on anything you&apos;d like to come back to — watchlists, reading lists and playlists all live here.</Empty>}
      </>
    );
  }
  if (seg === 'collections') {
    const cn = Object.keys(S.cols);
    body = (
      <>
        <form style={{ display: 'flex', gap: 8, marginTop: 14 }} onSubmit={(e) => {
          e.preventDefault();
          const n = name.trim();
          if (!n) return;
          if (S.cols[n]) { say('That collection already exists'); return; }
          act((s) => { s.cols[n] = []; });
          setName('');
        }}>
          <input className="inp" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="New collection, e.g. Weekend Movies" aria-label="New collection name" required />
          <button className="btn sm pri" type="submit">Create</button>
        </form>
        {cn.length
          ? cn.map((n) => (
            <button key={n} className="li" style={{ width: '100%' }} onClick={() => navigate(`/collections/${encodeURIComponent(n)}`)}>
              <span className="lit" style={{ flex: 1, textAlign: 'left' }}><b>{n}</b><span>{S.cols[n].length} item{S.cols[n].length === 1 ? '' : 's'}</span></span>
              <Icon n="chev" />
            </button>
          ))
          : <Empty title="No collections yet">Try “Late Night Drive”, “Marketing Knowledge” or “Books to Read This Year”.</Empty>}
      </>
    );
  }
  if (seg === 'journeys') {
    const js = S.jSaved.map((id) => E.C.journeyById[id]).filter(Boolean);
    body = js.length
      ? <div className="grid" style={{ marginTop: 14 }}>{js.map((j) => <JCard key={j.id} j={j} />)}</div>
      : <><Empty title="No journeys saved">Find them in Explore.</Empty><div style={{ textAlign: 'center' }}><button className="btn sm" onClick={() => navigate('/journeys')}>Browse journeys</button></div></>;
  }
  if (seg === 'done') {
    const ds = [...new Set([...S.done, ...Object.keys(S.fb).filter((k) => S.fb[k] === 'done')])].map((id) => BY[id]).filter(Boolean);
    body = ds.length
      ? <div style={{ marginTop: 10 }}>{ds.map((i) => <Li key={i.id} r={i} extra={<button className="x" aria-label={`Undo ${i.t}`} onClick={() => act((s) => { s.done = s.done.filter((x) => x !== i.id); if (s.fb[i.id] === 'done') delete s.fb[i.id]; })}><Icon n="refresh" s={18} /></button>} />)}</div>
      : <Empty title="Nothing completed yet">Mark things done from My Day, journeys or any detail page.</Empty>;
  }
  if (seg === 'recent') {
    const rs = S.recent.map((id) => BY[id]).filter(Boolean);
    body = rs.length ? <div style={{ marginTop: 10 }}>{rs.map((i) => <Li key={i.id} r={i} />)}</div> : <Empty title="Nothing viewed yet" />;
  }
  return (
    <>
      <Header t="Library" s="Everything you've saved, finished and planned." />
      <div className="seg" role="tablist" aria-label="Library">
        {SEGS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={seg === k} className={seg === k ? 'on' : ''} onClick={() => navigate(k === 'saved' ? '/library' : `/library/${k}`, { replace: true, keepScroll: true })}>{l}</button>
        ))}
      </div>
      {body}
    </>
  );
}

export function CollectionView({ name }: { name: string }) {
  const S = useAppState();
  const E = useEngine();
  const [confirm, setConfirm] = useState(false);
  const c = S.cols[name];
  if (!c) return <><Back to="/library/collections" /><Empty title="Collection not found" /></>;
  return (
    <>
      <Back to="/library/collections" />
      <h1 style={{ fontSize: 28 }}>{name}</h1>
      <p className="ss">{c.length} item{c.length === 1 ? '' : 's'} · add from any detail page</p>
      {c.length
        ? c.filter((id) => E.BY[id]).map((id) => <Li key={id} r={E.BY[id]} extra={<button className="x" aria-label={`Remove ${E.BY[id].t}`} onClick={() => act((s) => { s.cols[name] = s.cols[name].filter((x) => x !== id); })}><Icon n="x" s={18} /></button>} />)
        : <Empty title="Empty for now">Open anything and choose “Add to collection”.</Empty>}
      <button className="btn ghost dng" style={{ marginTop: 14 }} onClick={() => {
        if (!confirm) { setConfirm(true); return; }
        act((s) => { delete s.cols[name]; });
        navigate('/library/collections', { replace: true });
      }}><Icon n="trash" s={16} /> {confirm ? 'Tap again to delete' : 'Delete collection'}</button>
    </>
  );
}
