import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The app runs in the browser and reads the address itself, so every address (/pick, /journeys/j2 …)
  // serves the same static page. Files (icons, sw.js, the manifest, built code) are matched first.
  rewrites: async () => [{ source: '/:path+', destination: '/' }],
};

export default nextConfig;
