/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// In development the API is proxied through Vite, so the refresh-token cookie
// is first-party (same origin) and SameSite=Strict works without extra config.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: process.env.VITE_API_PROXY_TARGET ?? 'http://localhost:3000', changeOrigin: false },
      '/uploads': { target: process.env.VITE_API_PROXY_TARGET ?? 'http://localhost:3000', changeOrigin: false },
    },
  },
  build: {
    // Routes are code-split (see app/router/routes.tsx); the remaining entry chunk is
    // shared libraries (React, Framer Motion, router) that the public site needs too.
    chunkSizeWarningLimit: 600,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    // The full invitation designs are large; under a parallel run they need more than the 5 s default.
    testTimeout: 20000,
  },
});
