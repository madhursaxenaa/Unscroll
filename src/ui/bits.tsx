'use client';
/* Shared building blocks: cover art, tiles, list rows, chips, headers. Markup mirrors the prototype's. */
import { useState, type ReactNode } from 'react';
import type { Item } from '@/data/types';
import type { Rec } from '@/core/engine';
import { CATS } from '@/core/vocab';
import { dur, sub, justWatch } from '@/core/format';
import { scene } from '@/core/art';
import { PLATFORM_COLOURS } from '@/core/vocab';
import { Icon } from './Icon';
import { useAppState, useEngine } from './store';
import { openItem, toggleApp } from './actions';
import { navigate, goBack, useLocation, parentOf } from './router';

type Shape = 'poster' | 'sq' | 'wide';
const sceneCache = new Map<string, string>();
function sceneFor(it: Item, sh: Shape) {
  const k = it.id + '|' + sh;
  let s = sceneCache.get(k);
  if (!s) { s = scene(it, sh); sceneCache.set(k, s); }
  return s;
}

/** Images that failed to load this session (offline, removed upstream): show generated art instead. */
const broken = new Set<string>();

/** Cover art: the real poster or cover when we have one, otherwise generated art. */
export function Art({ it, sh, extra }: { it: Item; sh?: Shape; extra?: ReactNode }) {
  const S = useAppState();
  const [, setFailed] = useState(false);
  const shape = sh || CATS[it.c].sh;
  const byl = it.c === 'article' ? it.pub : it.by.split(' · ')[0].split(',')[0];
  const real = !!it.img && !broken.has(it.img);
  return (
    <span className={`art ${it.c === 'article' ? 'arta' : ''} ${real ? 'real' : ''}`}>
      {real
        ? <>
          {/* eslint-disable-next-line @next/next/no-img-element -- images come from the source's own CDN at the size we ask for */}
          <img className="scn" src={it.img} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"
            onError={() => { broken.add(it.img!); setFailed(true); }} style={{ objectFit: 'cover' }} />
          <span className="shade" />
        </>
        : <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: sceneFor(it, shape) }} />}
      {it.r ? <span className="rt" title="IMDb rating">★ {it.r.toFixed(1)}</span> : <Icon n={CATS[it.c].i} />}
      <span className="pc">{CATS[it.c].one}</span>
      <span className="pt">{it.t}<small>{byl}{it.y > 1000 && ['movie', 'series', 'doc'].includes(it.c) ? ' · ' + it.y : ''}</small></span>
      {S.saved.includes(it.id) && <span className="sv"><Icon n="bookmark" s={13} /></span>}
      {extra}
    </span>
  );
}

export function Mini({ it }: { it: Item }) {
  const E = useEngine();
  return <span className="mini"><Art it={it} sh="sq" extra={E.isDone(it.id) ? <span className="ck"><Icon n="check" s={22} /></span> : null} /></span>;
}

type RecLike = Rec | { it: Item; why?: string } | Item;
const itemOf = (r: RecLike): Item => ('it' in r ? r.it : r);
const whyOf = (r: RecLike) => ('it' in r ? r.why : '');

export function Tile({ r, sh }: { r: RecLike; sh?: Shape }) {
  const it = itemOf(r), why = whyOf(r);
  const shape = sh || CATS[it.c].sh;
  return (
    <button className={`tile ${shape}`} onClick={() => openItem(it.id)} aria-label={it.t}>
      <Art it={it} sh={shape} />
      <span className="ts">{it.r ? `IMDb ${it.r.toFixed(1)} · ` : ''}{dur(it)}</span>
      {why && <span className="tw">{why}</span>}
    </button>
  );
}

export function Li({ r, extra }: { r: RecLike; extra?: ReactNode }) {
  const it = itemOf(r), why = whyOf(r);
  return (
    <div className="li">
      <button className="lia" onClick={() => openItem(it.id)}>
        <Mini it={it} />
        <span className="lit">
          <b>{it.t}</b>
          <span>{CATS[it.c].one}{it.r ? ` · ★ ${it.r.toFixed(1)}` : ''} · {sub(it)}</span>
          {why && <em>{why}</em>}
        </span>
      </button>
      {extra}
    </div>
  );
}

export function Row({ title, list, sub: subtitle, more, sh }: { title: string; list: RecLike[]; sub?: string; more?: () => void; sh?: Shape }) {
  if (!list.length) return null;
  return (
    <section className="sec">
      <div className="sh"><h2>{title}</h2>{more && <button className="lnk" onClick={more}>See all</button>}</div>
      {subtitle && <p className="ss">{subtitle}</p>}
      <div className="row">{list.map((r) => <Tile key={itemOf(r).id} r={r} sh={sh} />)}</div>
    </section>
  );
}

export function Chip({ on, onClick, children, style }: { on?: boolean; onClick?: () => void; children: ReactNode; style?: React.CSSProperties }) {
  return <button className={`chip ${on ? 'on' : ''}`} aria-pressed={!!on} onClick={onClick} style={style}>{children}</button>;
}

/** Page header with notifications and profile buttons. */
export function Header({ t, s }: { t: ReactNode; s?: ReactNode }) {
  const S = useAppState();
  const E = useEngine();
  const unread = E.unread();
  return (
    <div className="top">
      <div className="gr"><h1>{t}</h1>{s && <p>{s}</p>}</div>
      <button className="ib" onClick={() => navigate('/notifications')} aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'}>
        <Icon n="bell" />{unread ? <span className="dot">{unread}</span> : null}
      </button>
      <button className="ib av" onClick={() => navigate('/profile')} aria-label="Profile">{(S.name || 'U')[0].toUpperCase()}</button>
    </div>
  );
}

export function Back({ to, label = 'Back' }: { to?: string; label?: string }) {
  const { path } = useLocation();
  return (
    <div className="top">
      <button className="ib" onClick={() => goBack(to || parentOf(path))} aria-label={label}><Icon n="back" /></button>
      <div className="gr" />
    </div>
  );
}

export const Plat = ({ p }: { p: string }) => <span className="plat" style={{ background: PLATFORM_COLOURS[p] || '#555' }}>{p}</span>;

/** "Streaming apps you have" chips. */
export function AppChips() {
  const S = useAppState();
  const E = useEngine();
  return (
    <div className="chips sc">
      {E.C.apps.filter((a) => a[0] !== 'youtube').map(([k, l]) => <Chip key={k} on={S.subs.includes(k)} onClick={() => toggleApp(k)}>{l}</Chip>)}
      <Chip on={E.noApps()} onClick={() => toggleApp('none')}>None of these</Chip>
    </div>
  );
}

/** Where a film or series streams, if we know — otherwise send people to JustWatch rather than guess. */
export function AppBadge({ it }: { it: Item }) {
  const E = useEngine();
  if (!['movie', 'series', 'doc'].includes(it.c)) return null;
  const a = E.appOf(it);
  if (!a)
    return (
      <div className="note-s" style={{ marginTop: 8 }}>
        <Icon n="globe" s={14} /> Streaming availability changes — <a href={justWatch(it.t)} target="_blank" rel="noopener" style={{ textDecoration: 'underline' }}>check JustWatch</a>
      </div>
    );
  const m = E.onMyApps(it);
  return <div style={{ marginTop: 8 }}><Plat p={E.APPN[a]} /><span className="note-s">{m === true ? '✓ on an app you have' : m === false ? 'not on your apps' : ''}</span></div>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="empty"><b>{title}</b>{children}</div>;
}
