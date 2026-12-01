import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Reads the gateway secret on the server side only (never sent to the browser).
function gatewayToken(): string {
  try {
    const f = fileURLToPath(new URL('../gateway/.env', import.meta.url));
    const m = fs.readFileSync(f, 'utf8').match(/^\s*(?:export\s+)?KSV_GATEWAY_TOKEN\s*=\s*(.*)$/m);
    return m ? m[1].trim().replace(/^['"]|['"]$/g, '') : '';
  } catch {
    return '';
  }
}


// Reads the KI token on the server side only (never sent to the browser).
function kiToken(): string {
  try {
    const m = fs.readFileSync(path.join(os.homedir(), 'KI', '.env'), 'utf8').match(/^KI_API_TOKEN=(.*)$/m);
    return m ? m[1].trim().replace(/^['"]|['"]$/g, '') : '';
  } catch {
    return '';
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      // KI central API: read-only, health and colors only. The token is added here, never sent to the browser.
      '^/ki/api/(healthz|colors)(\\?.*)?$': {
        target: 'http://127.0.0.1:5001',
        changeOrigin: true,
        rewrite: (p: string) => p.replace(/^\/ki/, ''),
        headers: { 'x-ki-token': kiToken() },
        bypass: (req: { method?: string }) => (req.method === 'GET' ? undefined : false),
      },
      '/ksv-api': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
        rewrite: (p: string) => p.replace(/^\/ksv-api/, '/api/ksv'),
        headers: { 'x-gateway-token': gatewayToken() },
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          'icons': ['lucide-react'],
        },
      },
    },
  },
});
