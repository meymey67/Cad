import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Cadence — Music Teacher Companion',
        short_name: 'Cadence',
        description: 'Day/Week/Month music timetable, 2026-2027 school timings, editable weekly class log, and Google Tasks + Calendar sync.',
        theme_color: '#4f46e5',
        background_color: '#f8fafc',
        display: 'standalone',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
  server: {
    headers: {
      // Required so Google OAuth popups can communicate back to your app
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    },
  },
});