import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
const net = (mode) => ({ name: 'net', resolveId: (id) => (id === 'virtual:net' ? fileURLToPath(new URL(mode === 'demo' ? './src/net.demo.js' : './src/net.js', import.meta.url)) : null) });
export default defineConfig(({ mode }) => ({
  plugins: [net(mode), react(), tailwind(), ...(mode === 'demo' ? [viteSingleFile()] : [])],
  build: { outDir: mode === 'demo' ? 'dist-demo' : 'dist', chunkSizeWarningLimit: 900, copyPublicDir: mode !== 'demo' },
  server: { proxy: { '/api': 'http://127.0.0.1:8787' } },
}));
