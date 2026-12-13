// Acceptance check on the built site: words that must never ship, and files that must.
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, extname } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const BANNED = [/shovel/i, /\bP[012]\b/, /mozilla/i, /fellowship/i, /\bhosted\b/i, /pricing/i, /target_count/];
const TEXT = new Set(['.html', '.js', '.css', '.txt', '.json', '.xml', '.svg']);
const REQUIRED = ['index.html', '404.html', 'llms.txt', 'bricks.json', 'og.png', 'sitemap.xml', 'data/library.json', 'data/dog-a.json', 'data/agent-demo.json'];

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* walk(p); else yield p;
  }
}
let bad = 0;
for (const f of REQUIRED) { try { await stat(join(DIST, f)); } catch { console.error(`missing: ${f}`); bad++; } }
for await (const f of walk(DIST)) {
  if (!TEXT.has(extname(f))) continue;
  // third-party library code (three.js) is not our copy
  if (/assets\/dog3d-|assets\/three/.test(f)) continue;
  const s = await readFile(f, 'utf8');
  for (const re of BANNED) { const m = s.match(re); if (m) { console.error(`${f.replace(DIST, '')}: banned "${m[0]}"`); bad++; } }
}
const html = await readFile(join(DIST, 'index.html'), 'utf8');
if (!/No physical validation exists yet/.test(html)) { console.error('index.html: missing "No physical validation exists yet"'); bad++; }
if (bad) { console.error(`check-dist: ${bad} problem(s)`); process.exit(1); }
console.log('check-dist: ok');
