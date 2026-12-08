import type { MetadataRoute } from 'next';

// Lets people add Unscroll to their home screen and open it like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Unscroll — Your Life. Curated.',
    short_name: 'Unscroll',
    description: 'What to watch, read or listen to next, with a one-line reason. No scrolling.',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0D0D0F',
    theme_color: '#0D0D0F',
    lang: 'en-IN',
    categories: ['entertainment', 'lifestyle'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/icons/icon.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
    shortcuts: [
      { name: 'Just tell me what to watch', short_name: 'Pick', url: '/pick', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Ask AI', short_name: 'Ask', url: '/ask', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  };
}
