import { defineConfig } from 'vite';
import { workflowHtml } from './scripts/workflow-html.mjs';
import { evidenceHtml } from './scripts/evidence-html.mjs';

// Recorded and computed content is written into the pages at build time, never typed:
// the worked example (index.html) and the record-quality and search blocks (more.html#evidence).
const fromData = {
  name: 'from-data',
  transformIndexHtml(html) {
    if (html.includes('<!-- WORKED-EXAMPLE')) html = html.replace(/<!-- WORKED-EXAMPLE[^>]*-->/, workflowHtml());
    if (html.includes('<!-- EVIDENCE-BLOCKS')) html = html.replace(/<!-- EVIDENCE-BLOCKS[^>]*-->/, evidenceHtml());
    return html;
  },
};

export default defineConfig({
  plugins: [fromData],
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 700, // three.js is lazy-loaded with the dog section
    rollupOptions: { input: { main: 'index.html', more: 'more.html' } },
  },
  server: { port: 4500 },
  preview: { port: 4500 },
});
