import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

// GitHub Pages serves the site from /<repo>/ — keep asset URLs relative to that base.
export default defineConfig({
  base: process.env.BASE_PATH ?? '/Clone-Hackathon-2026/',
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        dossier: fileURLToPath(new URL('./index.html', import.meta.url)),
        app: fileURLToPath(new URL('./app/index.html', import.meta.url)),
      },
    },
  },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
} as never);
