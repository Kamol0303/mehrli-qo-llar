import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  // Only expose explicitly PUBLIC_* variables to the browser bundle so legacy
  // VITE_* secrets or stale localhost URLs are never injected into client JS.
  envPrefix: 'PUBLIC_',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    // HMR is disabled when DISABLE_HMR=true or inside the AI Studio proxy runtime.
    hmr: process.env.DISABLE_HMR !== 'true' && !process.env.GOOGLE_RUNTIME,
  },
});
