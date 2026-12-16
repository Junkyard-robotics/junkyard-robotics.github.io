// Build-time snapshot of the mechanism library's published static files.
// Reads https://junkyard-robotics.github.io/Junkyard-library/catalog.json and the records and animated
// plates of the featured mechanisms, and writes public/data/library.json plus public/assets/lib/*.svg.
// If the network fails, the committed snapshot in public/data/ is kept and the build goes on.
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const LIB = 'https://junkyard-robotics.github.io/Junkyard-library/';
// Mechanisms featured on the page (chosen by the owner, 13 Dec 2026).
const EXTRA_PLATES = ['linkage.four_bar_crank_rocker']; // the Mechanisms brick's micro-animation
const FEATURED = ['linkage.jansen_leg', 'gear.planetary_set', 'cam_intermittent.geneva_drive', 'arm.scara'];
const root = new URL('../', import.meta.url);
const out = new URL('public/data/library.json', root);

// Fallback values: the strategy repository baseline, 13 Dec 2026. Used only when no snapshot exists
// and the library cannot be reached.
const FALLBACK = { ready: 156, families_with_mechanisms: 13, compliant: 28, reviewed: 0 };

async function get(path, type = 'json') {
  const res = await fetch(LIB + path, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  return type === 'json' ? res.json() : res.text();
}

try {
  const cat = await get('catalog.json');
  const featured = [];
  await mkdir(new URL('public/assets/lib/', root), { recursive: true });
  // the page is light only: drop each plate's dark-scheme override so it matches the page
  const plate = async (id) => {
    const svg = (await get(`plates/${id}.animated.svg`, 'text')).replace(/@media\s*\(prefers-color-scheme:\s*dark\)\s*\{svg\{[^}]*\}\}/, '');
    await writeFile(new URL(`public/assets/lib/${id}.animated.svg`, root), svg);
  };
  for (const id of EXTRA_PLATES) await plate(id);
  for (const id of FEATURED) {
    const rec = await get(`api/v1/mechanisms/${id}.json`);
    await plate(id);
    featured.push({
      id, name: rec.canonical_name, family: rec.family, family_label: rec.family_label, summary: rec.summary,
      input_motion: rec.input_motion, output_motion: rec.output_motion, dof: rec.dof,
      alternatives: rec.alternatives, plate: `assets/lib/${id}.animated.svg`, page: `${LIB}${rec.links?.html ?? `mechanisms/${id}/`}`,
    });
  }
  const snapshot = {
    fetched_from: LIB,
    fetched_at: new Date().toISOString().slice(0, 10),
    library_version: cat.library_version,
    catalog_hash: cat.catalog_hash,
    disclaimer: cat.disclaimer,
    counts: { ready: cat.counts.ready, families_with_mechanisms: cat.counts.families_with_mechanisms, compliant: cat.counts.compliant, reviewed: cat.counts.reviewed },
    // family labels and counts of what is published (no targets: the site shows what exists)
    families: cat.families.filter((f) => f.ready_count > 0).map((f) => ({ id: f.id, label: f.label, ready_count: f.ready_count })),
    featured,
  };
  await writeFile(out, JSON.stringify(snapshot, null, 1));
  console.log(`library snapshot: ${snapshot.counts.ready} mechanisms, ${featured.length} featured`);
} catch (err) {
  try {
    await readFile(out);
    console.warn(`library fetch failed (${err.message}); keeping the committed snapshot`);
  } catch {
    await writeFile(out, JSON.stringify({ counts: FALLBACK, families: [], featured: [], fallback: true }));
    console.warn(`library fetch failed (${err.message}); wrote baseline fallback counts`);
  }
}
