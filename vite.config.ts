/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  // Relative base so the build works at a domain root or a sub-path (e.g. GitHub Pages /duologue/).
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  worker: { format: 'es' },
  build: {
    // The 'charts' chunk is tree-shaken ECharts (~200 kB gzip), loaded only once a chat is opened.
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: { manualChunks: (id) => (/node_modules[\\/](echarts|zrender)[\\/]/.test(id) ? 'charts' : undefined) },
    },
  },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
