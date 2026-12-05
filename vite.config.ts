/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const base = '/75-hard-app/';

export default defineConfig({
  base,
  plugins: [
    react(),
    process.env.VITEST
      ? undefined
      : VitePWA({
          registerType: 'autoUpdate',
          includeAssets: ['favicon.svg', 'icons/*.png'],
          manifest: {
            id: base,
            name: '75 Hard',
            short_name: '75 Hard',
            description: 'A personal, offline log for the 75 Hard challenge.',
            theme_color: '#0c6e62',
            background_color: '#0c6e62',
            display: 'standalone',
            orientation: 'portrait',
            start_url: base,
            scope: base,
            lang: 'en',
            icons: [
              { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
              { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
              {
                src: 'icons/icon-512-maskable.png',
                sizes: '512x512',
                type: 'image/png',
                purpose: 'maskable',
              },
            ],
          },
          workbox: {
            globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,webmanifest}'],
            navigateFallback: 'index.html',
          },
        }),
  ].filter(Boolean),
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    include: ['src/**/*.test.ts'],
  },
});
