import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

const isHmrDisabled =
  process.env.DISABLE_HMR === 'true' || Boolean(process.env.GOOGLE_RUNTIME);

export default defineConfig({
  // Only expose explicitly PUBLIC_* variables to the browser bundle so legacy
  // VITE_* secrets or stale localhost URLs are never injected into client JS.
  envPrefix: 'PUBLIC_',
  plugins: [
    react(),
    tailwindcss(),
    ...(isHmrDisabled
      ? [
          {
            name: 'disable-vite-client-ws-when-hmr-off',
            enforce: 'post' as const,
            transform(code: string, id: string) {
              if (id.endsWith('/vite/dist/client/client.mjs')) {
                return {
                  code: code.replace(
                    'transport.connect(createHMRHandler(handleMessage));',
                    '/* HMR disabled: WebSocket transport skipped */'
                  ),
                  map: null,
                };
              }
            },
          },
        ]
      : []),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  optimizeDeps: {
    entries: ['index.html'],
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    // HMR and its WebSocket server are disabled when DISABLE_HMR=true or inside the AI Studio proxy runtime.
    hmr: !isHmrDisabled,
    ...(isHmrDisabled ? { ws: false as const } : {}),
    watch: {
      ignored: [
        '**/android/**',
        '**/ios/**',
        '**/play-store-assets/**',
        '**/pitch-deck/**',
        '**/data/**',
        '**/api/**',
        '**/functions/**',
        '**/.aistudio/**',
        '**/dist/**',
      ],
    },
  },
});
