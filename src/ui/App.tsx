'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { SampleProvider } from '@/data/sample-provider';
import { act, initState, revalidate, setCatalogue, setUI, storageOK, useAppState, useUI } from './store';
import { navigate, tabOf, TAB_PATHS, useLocation } from './router';
import { Icon } from './Icon';
import { Toasts } from './toasts';
import { Sheet } from './Sheet';
import { Pre } from './screens/Pre';
import { Home } from './screens/Home';
import { Pick } from './screens/Pick';
import { Explore, JourneyList, JourneyView } from './screens/Explore';
import { Ask } from './screens/Ask';
import { Day, NewPlan, PlanView, Routine } from './screens/Day';
import { Library, CollectionView } from './screens/Library';
import { Profile, DNA, Notifications, Settings, Privacy, About, DailyEditView } from './screens/Profile';
import { Releases } from './screens/Releases';
import { Cinema } from './screens/Cinema';
import { Back, Empty } from './bits';

const NAV: [string, string, string][] = [['home', 'home', 'Home'], ['explore', 'compass', 'Explore'], ['pick', 'dice', 'Pick'], ['ask', 'spark', 'Ask AI'], ['day', 'sun', 'My Day'], ['lib', 'lib', 'Library']];

function route(path: string): ReactNode {
  const [, a = '', b = ''] = path.split('/');
  const arg = decodeURIComponent(b);
  switch (a) {
    case '': return <Home />;
    case 'explore': return <Explore />;
    case 'pick': return <Pick />;
    case 'ask': return <Ask />;
    case 'day': return <Day seg={b === 'plans' ? 'plans' : 'today'} />;
    case 'library': return <Library seg={b || 'saved'} />;
    case 'profile': return <Profile />;
    case 'dna': return <DNA />;
    case 'notifications': return <Notifications />;
    case 'settings': return <Settings />;
    case 'privacy': return <Privacy />;
    case 'about': return <About />;
    case 'edit': return <DailyEditView />;
    case 'routine': return <Routine />;
    case 'releases': return <Releases />;
    case 'cinema': return <Cinema />;
    case 'journeys': return arg ? <JourneyView id={arg} /> : <JourneyList />;
    case 'collections': return <CollectionView name={arg} />;
    case 'plans': return arg === 'new' ? <NewPlan /> : <PlanView id={arg} />;
  }
  return <><Back /><Empty title="Page not found" /></>;
}

export default function App() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    // Phase 1 uses the sample catalogue; Phase 2 swaps in a live ContentProvider here.
    SampleProvider.load().then((c) => {
      if (!live) return;
      setCatalogue(c);
      initState();
      setReady(true);
    });
    const onWake = () => { revalidate(); setUI((u) => ({ tick: u.tick + 1 })); };
    const t = setInterval(onWake, 60_000);
    document.addEventListener('visibilitychange', onWake);
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') navigator.serviceWorker.register('/sw.js').catch(() => {});
    return () => { live = false; clearInterval(t); document.removeEventListener('visibilitychange', onWake); };
  }, []);
  if (!ready) return null;
  return <Shell />;
}

function Shell() {
  const S = useAppState();
  const ui = useUI();
  const { path } = useLocation();

  // splash → welcome (or straight in for returning users)
  useEffect(() => {
    if (S.stage !== 'splash') return;
    const t = setTimeout(() => act((s) => { s.stage = s.name && s.formats.length ? 'app' : 'welcome'; }), 1300);
    return () => clearTimeout(t);
  }, [S.stage]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setUI({ sheet: null }); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  if (S.stage !== 'app') return <><Pre /><Toasts /></>;
  const tab = tabOf(path);
  return (
    <>
      <div className="shell">
        <nav className="nav" aria-label="Main">
          <div className="brand wm">unscroll<b>.</b></div>
          {NAV.map(([k, i, l]) => (
            <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => navigate(TAB_PATHS[k])}>
              <Icon n={i} s={22} /><span>{l}</span>
            </button>
          ))}
        </nav>
        <main className="main" key={ui.booting ? 'boot' : 'main'}>
          {route(path)}
          {!storageOK && <div className="err">Local storage is unavailable — changes will be lost on refresh.</div>}
        </main>
      </div>
      <Sheet />
      <Toasts />
    </>
  );
}
