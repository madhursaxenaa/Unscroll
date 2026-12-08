'use client';
import type { Item, ReleaseRow } from '@/data/types';
import { CATS } from '@/core/vocab';
import { cdTxt, daysTo, today } from '@/core/util';
import { justWatch } from '@/core/format';
import { act, useAppState, useEngine } from '../store';
import { navigate } from '../router';
import { Icon } from '../Icon';
import { AppChips, Back, Chip, Empty, Mini, Plat } from '../bits';
import { toggleReminder } from '../actions';

const relItem = (r: ReleaseRow): Item => ({ id: r[0], c: r[4], t: r[2], by: r[3], y: 2026, m: 0, l: r[5], g: r[6].split(' '), md: [], d: r[7], x: [] });
const dl = (d: string) => new Date(d + 'T00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

export function Releases() {
  const S = useAppState();
  const E = useEngine();
  const C = E.C;
  const inWeek = today() >= C.releasesWeek.from && today() <= C.releasesWeek.to;
  const mine = (r: ReleaseRow) => (E.noApps() ? false : S.subs.includes(E.APPOF[r[3]]));
  const filt = E.hasApps() && S.relMine;
  const shown = filt ? C.releases.filter(mine) : C.releases;
  const hidden = C.releases.filter((r) => !shown.includes(r));
  const by: Record<string, ReleaseRow[]> = {};
  shown.forEach((r) => (by[r[1]] = by[r[1]] || []).push(r));
  return (
    <>
      <Back />
      <h1 style={{ fontSize: 28 }}>{inWeek ? 'New this week' : 'Week of 7–13 Dec 2026'}</h1>
      <p className="ss">Films and series arriving on Indian streaming platforms.</p>
      {!inWeek && <p className="note-s">This is a saved snapshot, not this week&apos;s list. Live release data arrives with the next update.</p>}
      <p className="lab">Your streaming apps</p>
      <AppChips />
      {E.hasApps()
        ? <div style={{ marginTop: 10 }}>
          <Chip on={S.relMine && !E.noApps()} onClick={() => act((s) => { s.relMine = true; })}>{E.noApps() ? 'Show everything' : 'Only on my apps'}</Chip>{' '}
          <Chip on={!S.relMine || E.noApps()} onClick={() => act((s) => { s.relMine = false; })}>Show everything</Chip>
        </div>
        : <p className="note-s" style={{ marginTop: 6 }}>Pick your apps to see only what you can actually watch.</p>}
      {!shown.length && <Empty title="Nothing new on your apps this week">{E.noApps() ? 'Everything this week is on a paid app. Free picks are in Explore → YouTube.' : 'Tap “Show everything” to see the rest.'}</Empty>}
      {Object.keys(by).sort().map((d) => (
        <div key={d}>
          <p className="dh">{dl(d)}{d === today() ? ' · today' : ''}</p>
          {by[d].map((r) => {
            const it = relItem(r), on = S.remind.includes(r[0]), off = E.hasApps() && !mine(r);
            return (
              <div key={r[0]} className="li" style={off ? { opacity: 0.55 } : undefined}>
                <span className="lia" style={{ cursor: 'default' }}>
                  <Mini it={it} />
                  <span className="lit">
                    <b>{r[2]}</b>
                    <span><Plat p={r[3]} />{CATS[r[4]].one} · {r[5]}{off ? ' · not on your apps' : ''}</span>
                    <em>{r[7]}</em>
                  </span>
                </span>
                <button className="x" onClick={() => toggleReminder(r[0])} aria-label={on ? `Reminder on for ${r[2]}` : `Remind me about ${r[2]}`} aria-pressed={on} style={on ? { color: 'var(--acc)' } : undefined}><Icon n="bell" s={18} /></button>
                <a className="x" href={justWatch(r[2].split(' · ')[0])} target="_blank" rel="noopener" aria-label={`Where to watch ${r[2]}`}><Icon n="chev" s={18} /></a>
              </div>
            );
          })}
        </div>
      ))}
      {filt && hidden.length > 0 && (
        <p className="note-s" style={{ marginTop: 14 }}>
          {hidden.length} more this week on apps you don&apos;t have ({[...new Set(hidden.map((r) => r[3]))].join(', ')}).{' '}
          <button className="lnk" onClick={() => act((s) => { s.relMine = false; })} style={{ display: 'inline', padding: 0 }}>Show them</button>
        </p>
      )}
      <h2 style={{ margin: '30px 0 4px' }}>Coming soon</h2>
      <p className="ss">Theatre dates are for India.</p>
      <div className="grid" style={{ marginTop: 10 }}>
        {C.coming.map((r) => {
          const dt = daysTo(r[1]);
          const h = r[8] === 'j2' ? 355 : r[8] === 'j10' ? 250 : r[0] === 'c2' ? 32 : 290;
          return (
            <div key={r[0]} className="evc" style={{ ['--h' as string]: h, width: 'auto' }}>
              <span>
                <span className="cd">{dl(r[1])} · {cdTxt(dt)}</span>
                <b>{r[2]}</b>
                <span className="note-s"><Plat p={r[3]} />{r[5]}</span>
                <p className="note-s" style={{ marginTop: 6 }}>{r[7]}</p>
              </span>
              {r[8]
                ? <button className="btn sm pri" style={{ marginTop: 12 }} onClick={() => navigate(`/journeys/${r[8]}`)}>{r[8] === 'j2' ? 'Start the binge' : 'Start the marathon'}</button>
                : <button className={`btn sm ${S.remind.includes(r[0]) ? 'on' : ''}`} aria-pressed={S.remind.includes(r[0])} style={{ marginTop: 12 }} onClick={() => toggleReminder(r[0])}><Icon n="bell" s={16} /> {S.remind.includes(r[0]) ? 'Reminder on' : 'Remind me'}</button>}
            </div>
          );
        })}
      </div>
      <p className="note-s" style={{ marginTop: 22 }}>
        Snapshot checked {C.meta.releasesChecked} from <a href={C.meta.releasesSource} target="_blank" rel="noopener" style={{ textDecoration: 'underline' }}>Esquire India</a> and Indian trade reports. Dates can shift — a live version would pull from a release-calendar API. Reminders are simulated.
      </p>
    </>
  );
}
