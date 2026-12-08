import { ClientApp } from './client';

// Every address (/, /pick, /journeys/j2 …) serves the same app; it reads the address in the browser.
export default function Page() {
  return <ClientApp />;
}
