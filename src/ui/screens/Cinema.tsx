'use client';
import { useEffect, useState } from 'react';
import type { Hold, Item, TheatreFilm } from '@/data/types';
import { tPrice, tVerdict, weekOf, runInfo, priceSummary, earliestOtt } from '@/core/theatre';
import { dmy, rs } from '@/core/util';
import { act, useAppState, useEngine } from '../store';
import { navigate, useLocation } from '../router';
import { Icon } from '../Icon';
import { Back, Chip, Mini } from '../bits';
import { setPriceAlert } from '../actions';

/** Price chart: weekend price vs cheapest weekday, with the budget line. White-centred points are reported prices. */
function PriceChart({ f, B, curve }: { f: TheatreFilm; B: number; curve: Record<Hold, number[]> }) {
  const n = f.run[1] + 1, cw = weekOf(f), W = 340, H = 150, px = 30, py = 16;
  const pts = [...Array(n - 1)].map((_, i) => tPrice(f, i + 1, curve));
  const mx = Math.max(B, ...pts.map((p) => p.typ)) * 1.12;
  const X = (i: number) => px + (i * (W - px - 10)) / (n - 1), Y = (v: number) => H - py - (v / mx) * (H - py * 2);
  const line = (k: 'typ' | 'low') => pts.map((p, i) => `${X(i).toFixed(1)},${Y(p[k]).toFixed(1)}`).join(' ');
  const isReal = (i: number, v: number) => pts[i].real && f.anch[i + 1]?.[0] === v;
  return (
    <svg className="pchart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Estimated ticket price by week for ${f.sh}`}>
      <line x1={px} x2={W - 10} y1={Y(B)} y2={Y(B)} stroke="#2fbf71" strokeDasharray="4 4" strokeWidth={1.2} />
      <text x={W - 12} y={Y(B) - 4} textAnchor="end" fontSize={9} fill="#2fbf71">your budget {rs(B)}</text>
      {cw <= n - 1 && (
        <>
          <rect x={X(cw - 1) - 9} y={py - 6} width={18} height={H - py * 2 + 12} rx={5} fill="currentColor" opacity={0.08} />
          <text x={X(cw - 1)} y={py - 8} textAnchor="middle" fontSize={9} fill="currentColor" opacity={0.7}>now</text>
        </>
      )}
      <polyline points={line('typ')} fill="none" stroke="var(--acc)" strokeWidth={2.2} strokeLinejoin="round" />
      <polyline points={line('low')} fill="none" stroke="var(--acc2)" strokeWidth={2} strokeDasharray="5 3" strokeLinejoin="round" />
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={X(i)} cy={Y(p.typ)} r={isReal(i, p.typ) ? 4.2 : 2.6} fill={isReal(i, p.typ) ? '#fff' : 'var(--acc)'} stroke="var(--acc)" strokeWidth={1.5} />
          <circle cx={X(i)} cy={Y(p.low)} r={isReal(i, p.low) ? 4.2 : 2.2} fill={isReal(i, p.low) ? '#fff' : 'var(--acc2)'} stroke="var(--acc2)" strokeWidth={1.5} />
          <text x={X(i)} y={H - 3} textAnchor="middle" fontSize={9} fill="currentColor" opacity={0.6}>W{i + 1}</text>
        </g>
      ))}
      <text x={X(n - 1) + 8} y={H - 3} textAnchor="end" fontSize={9} fill="currentColor" opacity={0.6}>OTT</text>
      <text x={X(n - 1) + 8} y={Y(0) - 4} textAnchor="end" fontSize={9} fill="#8b8bff">~{dmy(earliestOtt(f))}</text>
      {[0, 0.5, 1].map((k) => { const v = Math.round((mx * k) / 50) * 50; return <text key={k} x={px - 4} y={Y(v) + 3} textAnchor="end" fontSize={8} fill="currentColor" opacity={0.45}>{v}</text>; })}
    </svg>
  );
}

export function Cinema() {
  const S = useAppState();
  const E = useEngine();
  const { query } = useLocation();
  const seg = query.get('view') === 'price' ? 'price' : 'now';
  const focus = query.get('film');
  // while dragging, the slider shows a draft value; it is saved when you let go
  const [draft, setDraft] = useState<number | null>(null);
  const B = draft ?? (+S.budget || 250);
  const commit = () => { if (draft !== null) { act((s) => { s.budget = draft; }); setDraft(null); } };
  useEffect(() => { if (focus) document.getElementById('pr-' + focus)?.scrollIntoView({ block: 'start' }); }, [focus, seg]);
  const C = E.C, city = S.city;
  const bms = city ? `https://in.bookmyshow.com/explore/movies-${city}` : 'https://in.bookmyshow.com/';
  const head = (
    <>
      <Back />
      <h1 style={{ fontSize: 28 }}>In theatres now</h1>
      <p className="ss">How long each film is likely to stay, where to book, and when tickets get cheaper.</p>
      <div className="seg" role="tablist" aria-label="In theatres" style={{ marginTop: 12 }}>
        {([['now', 'Now showing', '/cinema'], ['price', 'Ticket price tracker', '/cinema?view=price']] as const).map(([k, l, to]) => (
          <button key={k} role="tab" aria-selected={seg === k} className={seg === k ? 'on' : ''} onClick={() => navigate(to, { replace: true, keepScroll: true })}>{l}</button>
        ))}
      </div>
    </>
  );
  if (seg === 'now')
    return (
      <>
        {head}
        <p className="lab">Your city (for showtimes)</p>
        <div className="chips sc">{C.cities.map(([k, l]) => <Chip key={k} on={city === k} onClick={() => act((s) => { s.city = s.city === k ? '' : k; })}>{l}</Chip>)}</div>
        {C.theatre.map((f) => {
          const ri = runInfo(f);
          const it: Item = { id: f.id, c: 'movie', t: f.sh, by: f.by, y: 2026, g: f.g, md: [], m: 0, l: '', d: '', x: [] };
          return (
            <article key={f.id} className="film">
              <div className="fh">
                <Mini it={it} />
                <div>
                  <span className="note-s">Released {dmy(f.rel)} · week {ri.week} · {f.l}</span>
                  <h2 style={{ display: 'block', fontSize: 20, lineHeight: 1.2, margin: '2px 0' }}>{f.t}</h2>
                  <span className="note-s">{f.by}</span>
                </div>
              </div>
              <p style={{ margin: '10px 0 0' }}>{f.d}</p>
              <div className="stat">
                <span><b>{ri.leaving}</b><span className="note-s">likely leaves most theatres (estimate)</span></span>
                <span><b>{ri.left}</b><span className="note-s">left in theatres, roughly</span></span>
                <span><b>{ri.ott}</b><span className="note-s">earliest on OTT</span></span>
              </div>
              <p className="note-s" style={{ marginTop: 10 }}><b>Box office:</b> {f.box} <b>Why this estimate:</b> {f.why}</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                <a className="btn sm pri" href={bms} target="_blank" rel="noopener"><Icon n="clock" s={16} /> Showtimes &amp; booking{city ? ` · ${C.cities.find((c) => c[0] === city)![1]}` : ''}</a>
                <a className="btn sm" href="https://www.district.in/movies/" target="_blank" rel="noopener">District</a>
                <button className="btn sm ghost" onClick={() => navigate(`/cinema?view=price&film=${f.id}`, { replace: true })}><Icon n="down" s={16} /> Price trend</button>
              </div>
            </article>
          );
        })}
        <p className="note-s" style={{ marginTop: 18 }}>
          How long a film stays is an estimate: its first-weekend trend, the big releases coming next, and the industry&apos;s 8-week theatre-to-OTT window for Hindi films. Box office figures from trade reports, checked {C.meta.theatreChecked}. Booking buttons open {city ? "your city's" : 'the'} listings on BookMyShow or District — live showtimes aren&apos;t loaded here yet. {city ? '' : 'Pick your city above to go straight to local listings.'}
        </p>
      </>
    );
  return (
    <>
      {head}
      <div className="panel" style={{ marginTop: 14 }}>
        <div className="bud">
          <b>Budget per ticket</b>
          <input type="range" min={100} max={600} step={10} value={B} aria-label="Budget per ticket" aria-valuetext={rs(B)}
            onChange={(e) => setDraft(+e.target.value)} onPointerUp={commit} onKeyUp={commit} onBlur={commit} />
          <b style={{ minWidth: 60, textAlign: 'right' }}>{rs(B)}</b>
        </div>
        <div className="bud" style={{ marginTop: 8 }}>
          <span className="note-s">Seats</span>
          {[1, 2, 3, 4].map((n) => <Chip key={n} on={+S.seats === n} onClick={() => act((s) => { s.seats = n; })}>{String(n)}</Chip>)}
          <span className="note-s" style={{ marginLeft: 'auto' }}>Total for {S.seats}: <b>{rs(B * S.seats)}</b></span>
        </div>
      </div>
      <div className="legend">
        <span><i style={{ background: 'var(--acc)' }} />Typical weekend price</span>
        <span><i style={{ background: 'var(--acc2)' }} />Cheapest weekday show</span>
        <span><i style={{ background: '#2fbf71' }} />Your budget</span>
        <span>○ reported price · • estimate</span>
      </div>
      {C.theatre.map((f) => {
        const cw = weekOf(f), v = tVerdict(f, B, C.curve), ps = priceSummary(f, C.curve), al = S.palert[f.id];
        return (
          <article key={f.id} className="film" id={`pr-${f.id}`}>
            <span className="note-s">Week {cw} · released {dmy(f.rel)}</span>
            <h2 style={{ display: 'block', fontSize: 20, margin: '2px 0' }}>{f.sh}</h2>
            <div className="stat">
              <span><b>{rs(ps.hi)}</b><span className="note-s">highest (opening)</span></span>
              <span><b>{rs(ps.now.typ)}</b><span className="note-s">this week, weekend</span></span>
              <span><b>{rs(ps.lo)}</b><span className="note-s">lowest expected</span></span>
            </div>
            <PriceChart f={f} B={B} curve={C.curve} />
            <div className={`verdict v-${v.k}`} aria-live="polite"><b>{v.t}</b>{v.s}</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
              <button className={`btn sm ${al ? 'on' : ''}`} aria-pressed={!!al} onClick={() => { commit(); setPriceAlert(f.id); }}><Icon n="bell" s={16} /> {al ? `Alert set at ${rs(al)}` : `Alert me when it drops to ${rs(B)}`}</button>
              <a className="btn sm ghost" href={bms} target="_blank" rel="noopener">Check today&apos;s prices</a>
            </div>
            <p className="note-s" style={{ marginTop: 8 }}>
              Starting price: {f.baseNote}.{Object.values(f.anch).length ? ' Reported: ' + Object.entries(f.anch).map(([w, a]) => `week ${w} ${rs(a[0])} (${a[1]})`).join('; ') + '.' : ''}
            </p>
          </article>
        );
      })}
      <div className="panel" style={{ marginTop: 16 }}>
        <b>Ways to pay less</b>
        <ul className="note-s" style={{ margin: '8px 0 0 18px', lineHeight: 1.6 }}>
          <li>Prices peak on the first weekend (Fri–Sun), when chains use dynamic pricing.</li>
          <li>Mon–Thu, and especially morning shows, are cheaper. Some chains have run ₹99 Tuesday offers.</li>
          <li>Big hits sometimes cut prices later in their run — Ramayana went to ₹99 in select theatres in its third week.</li>
          <li>If a film never gets near your budget, its OTT date is usually about 8 weeks after release.</li>
        </ul>
      </div>
      <p className="note-s" style={{ marginTop: 14 }}>
        This works like a price-history tracker, but cinema ticket history isn&apos;t published, so the curves are a model: a starting price, a week-by-week decline based on how the film is holding, and a weekday discount. Points with a white centre are prices reported in the press. Alerts are simulated. A live version would read prices from BookMyShow or PVR INOX (with permission) and track them daily.
      </p>
    </>
  );
}
