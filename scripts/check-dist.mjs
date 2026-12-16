// Acceptance check on the built site: words that must never ship, and files that must.
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, extname } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const BANNED = [/shovel/i, /\bP[012]\b/, /mozilla/i, /fellowship/i, /\bhosted\b/i, /pricing/i, /target_count/];
const TEXT = new Set(['.html', '.js', '.css', '.txt', '.json', '.xml', '.svg']);
const REQUIRED = ['index.html', 'more.html', '404.html', 'llms.txt', 'bricks.json', 'og.png', 'sitemap.xml', 'data/library.json', 'data/dog-a.json', 'data/agent-demo.json', 'data/brick-jansen.json', 'data/fourbar-sweep.json', 'data/scavenger.json'];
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
const want = { index: 'top,market,platform,agents,scavenger,dog,today,principles', more: 'why,composition,codesign,capabilities,bricks,loop,evidence' };
if (order(html) !== want.index) { console.error(`index.html section order: ${order(html)}`); bad++; }
if (order(more) !== want.more) { console.error(`more.html section order: ${order(more)}`); bad++; }
if (!/Illustrative walkthrough — how an agent would use Junkyard\. Not real output\./.test(more)) { console.error('more.html: missing walkthrough badge'); bad++; }
if (!/href="\/more\.html#capabilities"/.test(html)) { console.error('index.html: missing "find out more about the bricks" link'); bad++; }
const bricks = JSON.parse(await readFile(join(DIST, 'bricks.json'), 'utf8')).bricks;
const liveCaps = bricks.filter((b) => b.kind === 'capability' && b.status === 'live').map((b) => b.id).sort().join();
if (liveCaps !== 'component-selection,search-by-robot-role,simulation') { console.error(`live capabilities: ${liveCaps}`); bad++; }
if (!/No physical validation exists yet/.test(html)) { console.error('index.html: missing "No physical validation exists yet"'); bad++; }
// clarity pass: retired copy must not come back, in the home page or any script it loads (dog3d-* included,
// which the banned-word scan above skips as library code)
for await (const f of walk(DIST)) {
  if (!f.endsWith('dist/index.html') && !(f.includes('/assets/') && extname(f) === '.js')) continue;
  const s = await readFile(f, 'utf8');
  for (const w of ['loads OK', 'Proof, not promises']) if (s.includes(w)) { console.error(`${f.replace(DIST, '')}: retired copy "${w}"`); bad++; }
}
// more.html#evidence keeps the full detail moved out of the home page
const evidence = (more.match(/<section id="evidence"[\s\S]*?<\/section>/) || [''])[0];
if (!/id="gate-list"/.test(evidence) || !/<code>mobility<\/code>/.test(evidence)) { console.error('more.html#evidence: missing the checks list'); bad++; }
if (!/id="bench"/.test(evidence) || !/86\.4%/.test(evidence)) { console.error('more.html#evidence: missing the benchmark'); bad++; }

// ---------- PRD v3.1 (Scavenger) ----------
const fail = (m) => { console.error(m); bad++; };
const part = (re, name) => { const m = html.match(re); if (!m) fail(`index.html: missing ${name}`); return m ? m[0] : ''; };
const text = (h) => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const strip = part(/<nav class="strip"[\s\S]*?<\/nav>/, 'sub-hero strip');
const scav = part(/<section id="scavenger"[\s\S]*?<\/section>/, '#scavenger');
const todayCard = part(/<article class="card" id="scav-today">[\s\S]*?<\/article>/, 'Scavenger card in #today');
const scavData = JSON.parse(await readFile(join(DIST, 'data/scavenger.json'), 'utf8'));
// hero (clarity pass): the lede, with the library's count in a <span data-count>, and exactly two buttons
const hero = part(/<section id="top"[\s\S]*?<\/section>/, '#top');
if (!/An open-source library of \d+ mechanisms your AI agent can search and simulate\. It computes motion only: no strength checks yet\./.test(text(hero))) fail('hero: subheadline');
if (!/<p class="lede">An open-source library of <span data-count="ready">\d+<\/span> mechanisms/.test(hero)) fail('hero: the count must be <span data-count="ready">');
const ctas = [...(html.match(/<section id="top"[\s\S]*?<div class="ctas">([\s\S]*?)<\/div>/) || [, ''])[1].matchAll(/>([^<]+)<\/a>/g)].map((m) => m[1]);
if (ctas.join('|') !== 'Explore the mechanism library|See an agent use it') fail(`hero buttons: ${ctas.join('|')}`);
// strip: four cards, order and links, the "Coming next" line
const cards = [...strip.matchAll(/<a href="([^"]+)"><b>([^<]+)<\/b>/g)].map((m) => `${m[2]}>${m[1]}`).join('\n');
const wantCards = ['Literature study>https://github.com/Junkyard-robotics/Litterature-study', 'Scavenger>https://github.com/Junkyard-robotics/Scavenger', 'Mechanism library>https://junkyard-robotics.github.io/Junkyard-library/', 'Biomimicry>https://github.com/Junkyard-robotics/biomimicry'].join('\n');
if (cards !== wantCards) fail(`strip cards:\n${cards}`);
if (!text(strip).includes('Coming next: libraries for joints, actuators, transmissions, materials and structural elements.')) fail('strip: "Coming next" line');
// #scavenger: the PRD's sentences word for word
for (const sentence of [
  'Scavenger is an open-source Junkyard library and engine that turns everyday objects into robot parts.',
  'Give it a product link or a few photos and it identifies the object, pulls its published dimensions, weight and materials, rebuilds it as clean parametric CAD, and marks where it can be mounted, drilled or clamped.',
  'It then works out which robot roles each part can fill (a skate wheel as a drive wheel, an IKEA cart as a chassis, a bike helmet as a shell) and which small printed adapter would connect it.',
  'It also works in reverse: ask for "something that rolls and carries 5 kg" and it returns matching objects with cost and confidence.',
  'Every value states where it came from, and anything unknown stays marked unknown.',
  'The library is queryable by AI agents, so a robot design can use existing hardware and repurposed objects first and print only what is missing.',
  'Records are digital. Check fit and strength on your own unit before relying on them.',
]) if (!text(scav).includes(sentence)) fail(`#scavenger: missing "${sentence.slice(0, 50)}…"`);
// status belongs to #today only: no status label or count in the strip or #scavenger (incl. what the visuals render)
const rendered = JSON.stringify([scavData.step1.name, scavData.step2, scavData.step3, scavData.step4]);
for (const [where, t] of [['strip', text(strip)], ['#scavenger', text(scav)], ['#scavenger visuals', rendered]]) {
  for (const re of [/\bLive\b/, /In progress/i, /On the workbench/i, /\b\d+\s+(objects|records|items)\b/i, /\bnot yet\b/i]) { const m = t.match(re); if (m) fail(`${where}: status or count "${m[0]}"`); }
  for (const re of [/\btested\b/i, /\bproven\b/i, /\bvalidated\b/i, /\bverified\b/i, /\bsafe\b/i, /\bcertified\b/i]) { const m = t.match(re); if (m) fail(`${where}: banned word "${m[0]}"`); }
}
// object and product names only inside #scavenger
const names = new Set([scavData.step1.name, ...scavData.step3.results.map((r) => r.name), ...scavData.step3.not_evaluated.map((r) => r.name), 'IKEA', 'Pololu', 'skate wheel', 'bike helmet']);
const outside = text(html.replace(scav, '')) + text(more);
for (const n of names) if (outside.toLowerCase().includes(n.toLowerCase())) fail(`object or product name outside #scavenger: "${n}"`);
// #today figures are never typed: the card holds placeholders and reads data/scavenger.json
const cardText = text(todayCard).replace(/\b3D\b/g, '');
if (/\d/.test(cardText)) fail(`#today Scavenger card: hard-coded figure in "${cardText.match(/[^.]*\d[^.]*/)[0].trim()}"`);
for (const k of ['objects', 'complete', 'reviewed']) {
  if (!new RegExp(`data-scav="${k}"`).test(todayCard)) fail(`#today Scavenger card: no slot for ${k}`);
  if (!Number.isInteger(scavData.today[k])) fail(`data/scavenger.json: today.${k} missing`);
}
for (const f of [scavData.step1.model, scavData.step1.thumb, scavData.step2.adapter, scavData.step2.robot]) { try { await stat(join(DIST, f)); } catch { fail(`missing Scavenger file ${f}`); } }
if (!bricks.some((b) => b.id === 'scavenger' && b.kind === 'library') || !bricks.some((b) => b.id === 'literature-study' && b.kind === 'resource')) fail('bricks.json: Scavenger or literature study entry');
const llms = await readFile(join(DIST, 'llms.txt'), 'utf8');
if (!/github\.com\/Junkyard-robotics\/Scavenger/.test(llms) || !/Litterature-study/.test(llms)) fail('llms.txt: Scavenger or literature study entry');

if (bad) { console.error(`check-dist: ${bad} problem(s)`); process.exit(1); }
console.log('check-dist: ok');
