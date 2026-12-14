// Acceptance check on the built site: words that must never ship, and files that must.
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, extname } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const BANNED = [/shovel/i, /\bP[012]\b/, /mozilla/i, /fellowship/i, /\bhosted\b/i, /pricing/i, /target_count/];
const TEXT = new Set(['.html', '.js', '.css', '.txt', '.json', '.xml', '.svg']);
const REQUIRED = ['index.html', 'more.html', '404.html', 'llms.txt', 'bricks.json', 'og.png', 'sitemap.xml', 'data/library.json', 'data/dog-a.json', 'data/agent-demo.json', 'data/brick-jansen.json', 'data/fourbar-sweep.json'];
// Market names may appear only inside #market (PRD v2 §1)
const MARKET = [/LeRobot/, /Hugging Face/, /GR00T/, /Isaac Lab/, /\bROS\b/, /SO-10[01]/, /Schematik/, /\bFlux\b/, /Quilter/, /\bZoo\b/, /\bAdam\b/, /NEOCAD/i, /Hestus/, /NVIDIA/i];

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
  // outside index.html, no market names at all; inside it, only within the #market section
  const rest = f.endsWith('dist/index.html') ? s.replace(/<section id="market"[\s\S]*?<\/section>/, '') : s;
  for (const re of MARKET) { const m = rest.match(re); if (m) { console.error(`${f.replace(DIST, '')}: market name "${m[0]}" outside #market`); bad++; } }
}
const html = await readFile(join(DIST, 'index.html'), 'utf8');
const more = await readFile(join(DIST, 'more.html'), 'utf8');
const order = (page) => [...page.matchAll(/<section id="([a-z]+)"/g)].map((m) => m[1]).join();
const want = { index: 'top,market,platform,agents,dog,today,principles', more: 'why,composition,codesign,capabilities,bricks,loop' };
if (order(html) !== want.index) { console.error(`index.html section order: ${order(html)}`); bad++; }
if (order(more) !== want.more) { console.error(`more.html section order: ${order(more)}`); bad++; }
if (!/Illustrative walkthrough — how an agent would use Junkyard\. Not real output\./.test(more)) { console.error('more.html: missing walkthrough badge'); bad++; }
if (!/href="\/more\.html#capabilities"/.test(html)) { console.error('index.html: missing "find out more about the bricks" link'); bad++; }
const bricks = JSON.parse(await readFile(join(DIST, 'bricks.json'), 'utf8')).bricks;
const liveCaps = bricks.filter((b) => b.kind === 'capability' && b.status === 'live').map((b) => b.id).sort().join();
if (liveCaps !== 'component-selection,simulation') { console.error(`live capabilities: ${liveCaps}`); bad++; }
if (!/No physical validation exists yet/.test(html)) { console.error('index.html: missing "No physical validation exists yet"'); bad++; }
if (bad) { console.error(`check-dist: ${bad} problem(s)`); process.exit(1); }
console.log('check-dist: ok');
