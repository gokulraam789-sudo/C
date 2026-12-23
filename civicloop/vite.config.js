import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',                 // a new version installs itself; it shows the next time the app is opened
      includeAssets: ['favicon.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'CivicLoop',
        short_name: 'CivicLoop',
        description: 'Report civic issues, track them and hold departments accountable.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#0f2556',
        background_color: '#ffffff',
        lang: 'en-IN',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Only the app shell (our own pages, styles, scripts, fonts, icons) is saved for offline use.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        // Nothing else is cached on purpose: no login calls, no complaint data, no POST requests, no map tiles.
        runtimeCaching: [],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
    }),
  ],
  server: { host: true, port: 5173 },
});
