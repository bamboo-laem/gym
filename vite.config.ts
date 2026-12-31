import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative, so the build works under any address.
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['gym-icon.svg', 'gym-icon-180.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,woff2}'] },
      manifest: {
        name: 'Gym',
        short_name: 'Gym',
        description: 'A private gym log that works offline.',
        // The id must stay the same for good: it is how a phone knows that this is the app it installed.
        id: '/gym/',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#151a1f',
        theme_color: '#151a1f',
        icons: [
          { src: 'gym-icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'gym-icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'gym-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['tests/**/*.test.ts'] },
});
