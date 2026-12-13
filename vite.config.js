import { defineConfig } from 'vite';

export default defineConfig({
  build: { outDir: 'dist', chunkSizeWarningLimit: 700 }, // three.js is lazy-loaded with the dog section
  server: { port: 4500 },
  preview: { port: 4500 },
});
