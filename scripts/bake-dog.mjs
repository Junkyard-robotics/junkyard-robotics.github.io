// Bakes the filmed dog (dog-a) from the published biomimicry showcase into public/data/dog-a.json.
// Everything here is copied from the showcase's own project files (kinematic_graph.json, motion,
// gait.json and the video keypoints); nothing is invented. Rounding only, to keep the file small.
//
//   npm run bake-dog                      # fetch the live showcase page
//   npm run bake-dog -- path/to/index.html  # or read a local copy
import { readFile, writeFile } from 'node:fs/promises';

const SRC = 'https://junkyard-robotics.github.io/biomimicry/dog-a/index.html';
const arg = process.argv[2];
const html = arg ? await readFile(arg, 'utf8') : await (await fetch(SRC)).text();
const m = html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/);
if (!m) throw new Error('no project data block in the showcase page');
const D = JSON.parse(m[1]);
const F = D.files;
const KG = F['kinematic_graph.json'], MO = F['motion.json'], GAIT = F['gait.json'], SK = F['skeleton.json'];

const r = (x, n = 4) => (Array.isArray(x) ? x.map((v) => r(v, n)) : x == null ? x : +x.toFixed(n));
const val = (q) => (q && typeof q === 'object' && 'value' in q ? q.value : q);

const out = {
  source: { page: SRC.replace('index.html', ''), project: D.project, hash: D.hash, wording: F['report.json'].wording },
  reference_length_m: r(SK.reference_length_m.value),
  kinematics: {
    root: KG.root,
    root_trajectory: { position_m: r(KG.root_trajectory.position_m), rotation: r(KG.root_trajectory.rotation) },
    links: KG.links.map((l) => ({ id: l.id, parent: l.parent, tip_m: r(l.tip_m), points_m: Object.fromEntries(Object.entries(l.points_m).map(([k, v]) => [k, r(v)])) })),
    joints: KG.joints.map((j) => ({
      id: j.id, parent: j.parent, child: j.child, type: j.type, origin_m: r(j.origin_m), home: r(j.home),
      observed: j.observed !== false, confidence: j.confidence,
      coordinates: j.coordinates.map((c) => ({
        id: c.id, axis_child: r(c.axis_child), observed_range_deg: r(c.observed_range_deg, 2),
        trajectory_deg: r(c.trajectory_deg, 2), neutral_deg: c.neutral_deg,
      })),
    })),
  },
  motion: { samples: MO.samples, joints: MO.joints, positions: r(D.motion.positions), stride_m: r(D.motion.stride) },
  gait: {
    period_s: r(val(GAIT.period_s), 3), stride_length_m: r(val(GAIT.stride_length_m), 3), speed_m_s: r(val(GAIT.speed_m_s), 3),
    feet: Object.fromEntries(Object.entries(GAIT.feet).map(([k, f]) => [k, { duty_factor: r(val(f.duty_factor), 3) }])),
    contact: GAIT.contact,
  },
  video: (() => {
    const v = D.videos[0];
    return {
      view: v.view, fps: v.fps, cycle_start_s: v.cycle_start_s, period_s: v.period_s, size: v.size,
      names: SK.joints.map((j) => j.id), keypoints: v.keypoints, confidence: v.confidence,
    };
  })(),
};

await writeFile(new URL('../public/data/dog-a.json', import.meta.url), JSON.stringify(out));
console.log('dog-a baked from', D.hash, '→ public/data/dog-a.json');
