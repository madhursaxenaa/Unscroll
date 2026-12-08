'use client';
import dynamic from 'next/dynamic';

// The app runs entirely in the browser in Phase 1: its data lives in localStorage and picks depend on the user's local time.
const App = dynamic(() => import('@/ui/App'), { ssr: false });

export function ClientApp() {
  return <App />;
}
