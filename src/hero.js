// Hero: the signature loop. Everything up to the robot is real data from the biomimicry project:
// the filmed clip, the detector's keypoints on each frame, and the fitted skeleton's motion over one
// gait cycle (public/data/dog-a.json). Only the robot shell at the end is drawn here, and it is
// labelled as an artist's impression for as long as it is visible.
import { $, $$, svg, loop, clamp, lerp, ease, reduced, loadDog } from './util.js';
import { buildK9 } from './k9.js';

const W = 640, H = 420, GROUND = 368, S = 400, CX = 336; // side view: x forward → right, z up
// the video card, in SVG units (matches .hero-canvas video in CSS: left 12%, top 10%, width 76%)
const VID = { x: 76.8, y: 42, w: 486.4 };
// timeline (s)
const T_MORPH = 2.6, T_SKEL = 3.8, T_WALK = 4.6, T_ROBOT = 7.6, T_K9 = 9.4, T_HOLD = 13.4, T_END = 14.2;
const CYCLE_S = 3.0; // one gait cycle, slowed down from the measured 0.70 s so the eye can follow it

export const LEGS = [
  ['shoulder_l', 'elbow_l', 'wrist_l', 'fore_paw_l'], ['hip_l', 'knee_l', 'hock_l', 'hind_paw_l'],
  ['shoulder_r', 'elbow_r', 'wrist_r', 'fore_paw_r'], ['hip_r', 'knee_r', 'hock_r', 'hind_paw_r'],
];
const PAWS = ['fore_paw_l', 'hind_paw_l', 'fore_paw_r', 'hind_paw_r'];

export async function initHero() {
  const root = $('#hero-svg'), video = $('#hero-video');
  const caps = $$('#hero-caption li');
  const D = await loadDog();
  const M = D.motion, N = M.samples, idx = Object.fromEntries(M.joints.map((n, i) => [n, i]));
  const minZ = Math.min(...M.positions.flatMap((f) => PAWS.map((p) => f[idx[p]][2])));
  const P = (k, name) => { const p = M.positions[k][idx[name]]; return [CX + p[0] * S, GROUND - (p[2] - minZ) * S, p[1]]; };
  const at = (phase, name) => {
    const x = (((phase % 1) + 1) % 1) * N, i = Math.floor(x) % N, j = (i + 1) % N, t = x - Math.floor(x);
    const a = P(i, name), b = P(j, name);
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  };
  const mid = (phase, a, b) => { const p = at(phase, a), q = at(phase, b); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; };

  // ---------- static layers ----------
  const defs = svg('defs', {}, root);
  const hatch = svg('pattern', { id: 'hh', width: 8, height: 8, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
  svg('rect', { width: 2, height: 8, fill: '#1F2023', opacity: 0.18 }, hatch);
  const grid = svg('g', { opacity: 0 }, root);
  for (let i = 0; i < 6; i++) svg('line', { x1: 0, x2: W, y1: GROUND + i * i * 3.2, y2: GROUND + i * i * 3.2, stroke: '#D6D4CD', 'stroke-width': 1 }, grid);
  const gridV = svg('g', {}, grid);
  for (let i = -2; i < 24; i++) svg('line', { x1: i * 40, x2: i * 40 - 60, y1: GROUND, y2: H, stroke: '#D6D4CD', 'stroke-width': 1 }, gridV);
  const traceG = svg('g', { opacity: 0 }, root);
  const traces = PAWS.map((p) => svg('polyline', { fill: 'none', stroke: '#F39A33', 'stroke-width': p.endsWith('_r') ? 2 : 1.3, opacity: p.endsWith('_r') ? 1 : 0.55, 'stroke-linejoin': 'round' }, traceG));

  // the robot (artist's impression): drawn under and over the bars
  const robotBack = svg('g', { opacity: 0 }, root);
  const model = svg('g', { opacity: 0 }, root);
  const robotFront = svg('g', { opacity: 0 }, root);
  const sticks = svg('g', { opacity: 0 }, root);
  const k9 = buildK9(root, defs, LEGS);
  const kpG = svg('g', {}, root);

  // bars: the far (left) legs first, faded; then the ghosted head/neck/tail; the trunk; the near legs
  const bars = [];
  const bar = (parent, a, b, far, ghost) => {
    const g = svg('g', { opacity: ghost ? 0.35 : far ? 0.55 : 1 }, parent);
    const body = svg('rect', { y: -5.5, height: 11, rx: 5.5, fill: '#C4C4C1', stroke: '#8A8D90', 'stroke-width': 1 }, g);
    const inset = svg('rect', { y: -2.2, height: 4.4, rx: 2.2, fill: '#6F7378' }, g);
    bars.push({ g, body, inset, a, b });
  };
  const bearing = (parent, name, far) => {
    const g = svg('g', { opacity: far ? 0.6 : 1 }, parent);
    svg('circle', { r: 8.5, fill: '#1A1A1A' }, g);
    svg('circle', { r: 5.4, fill: '#D4A72C' }, g);
    svg('circle', { r: 1.6, fill: '#1A1A1A' }, g);
    return { g, name };
  };
  const cap = (parent, name, far) => {
    const g = svg('g', { opacity: far ? 0.6 : 1 }, parent);
    svg('rect', { x: -8, y: -8, width: 16, height: 16, rx: 3.5, fill: '#1A1A1A' }, g);
    svg('circle', { r: 2.5, fill: '#D4A72C' }, g);
    return { g, name };
  };
  const joints = [];
  const pads = [];
  const legBars = (leg, far) => {
    for (let i = 0; i < 3; i++) bar(model, leg[i], leg[i + 1], far);
    for (let i = 1; i < 3; i++) joints.push(bearing(model, leg[i], far));
    pads.push({ el: svg('ellipse', { rx: 8, ry: 3.5, fill: '#24272C', opacity: far ? 0.6 : 1 }, model), name: leg[3] });
  };
  legBars(LEGS[0], true); legBars(LEGS[1], true);
  bar(model, 'neck_base', 'head_base', false, true); bar(model, 'head_base', 'nose', false, true); bar(model, 'tail_base', 'tail_tip', false, true);
  bar(model, 'SH', 'HP'); // trunk: shoulder mid → hip mid
  legBars(LEGS[2], false); legBars(LEGS[3], false);
  const caps2 = [cap(model, 'shoulder_r'), cap(model, 'hip_r')];

  // skeleton sticks (stage between keypoints and bars)
  const stickPairs = [...LEGS.flatMap((l) => [[l[0], l[1]], [l[1], l[2]], [l[2], l[3]]]), ['SH', 'HP'], ['neck_base', 'head_base'], ['head_base', 'nose'], ['tail_base', 'tail_tip'], ['shoulder_l', 'shoulder_r'], ['hip_l', 'hip_r']];
  const stickEls = stickPairs.map(([a, b]) => ({ a, b, el: svg('line', { stroke: '#4A4F58', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, sticks) }));

  // keypoints: one dot per detector keypoint that the motion also carries
  const vnames = D.video.names, vk = D.video.keypoints, vconf = D.video.confidence;
  const kps = vnames.map((n, i) => ({ n, i, inMotion: n in idx, el: svg('circle', { r: 4.2, fill: '#F39A33', stroke: '#fff', 'stroke-width': 1.2 }, kpG) }));
  const vs = VID.w / D.video.size[0];
  const vidPt = (f, i) => { const p = vk[f][i]; return p[0] < 0 ? null : [VID.x + p[0] * vs, VID.y + p[1] * vs]; };

  // robot shell (artist's impression), built around the same skeleton
  const shell = { fill: 'url(#hh)', stroke: '#5E6063', 'stroke-width': 1.6, 'stroke-dasharray': '5 4' };
  const shellBase = { fill: '#F4F2EC', opacity: 0.92 };
  const mk = (parent) => { const g = svg('g', {}, parent); return { g, base: svg('path', shellBase, g), hat: svg('path', shell, g) }; };
  const torso = mk(robotFront), head = mk(robotFront);
  const legShellsFar = [0, 1].flatMap(() => [mk(robotBack), mk(robotBack)]);
  const legShellsNear = [0, 1].flatMap(() => [mk(robotFront), mk(robotFront)]);
  const motors = ['shoulder_r', 'hip_r', 'elbow_r', 'knee_r'].map((n) => {
    const g = svg('g', {}, robotFront);
    svg('circle', { r: 11, fill: '#2C3038', stroke: '#5E6063', 'stroke-dasharray': '4 3', 'stroke-width': 1.5 }, g);
    const rotor = svg('line', { x1: 0, y1: 0, x2: 0, y2: -8, stroke: '#F39A33', 'stroke-width': 2.5, 'stroke-linecap': 'round' }, g);
    return { g, rotor, n };
  });
  const capsule = (a, b, r) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * r, ny = dx / L * r;
    return `M${a[0] + nx},${a[1] + ny} L${b[0] + nx},${b[1] + ny} A${r},${r} 0 0 1 ${b[0] - nx},${b[1] - ny} L${a[0] - nx},${a[1] - ny} A${r},${r} 0 0 1 ${a[0] + nx},${a[1] + ny}Z`;
  };
  const setShell = (s, d) => { s.base.setAttribute('d', d); s.hat.setAttribute('d', d); };

  // ---------- pose ----------
  const pos = (phase, n) => (n === 'SH' ? mid(phase, 'shoulder_l', 'shoulder_r') : n === 'HP' ? mid(phase, 'hip_l', 'hip_r') : at(phase, n));
  function pose(phase) {
    for (const b of bars) {
      const a = pos(phase, b.a), c = pos(phase, b.b), L = Math.hypot(c[0] - a[0], c[1] - a[1]), ang = Math.atan2(c[1] - a[1], c[0] - a[0]) * 180 / Math.PI;
      b.g.setAttribute('transform', `translate(${a[0]},${a[1]}) rotate(${ang})`);
      b.body.setAttribute('x', -5.5); b.body.setAttribute('width', L + 11);
      b.inset.setAttribute('x', 8); b.inset.setAttribute('width', Math.max(0, L - 16));
    }
    for (const j of [...joints, ...caps2]) { const p = pos(phase, j.name); j.g.setAttribute('transform', `translate(${p[0]},${p[1]})`); }
    for (const p of pads) { const q = pos(phase, p.name); p.el.setAttribute('cx', q[0]); p.el.setAttribute('cy', q[1] + 2); }
    for (const s of stickEls) { const a = pos(phase, s.a), b = pos(phase, s.b); s.el.setAttribute('x1', a[0]); s.el.setAttribute('y1', a[1]); s.el.setAttribute('x2', b[0]); s.el.setAttribute('y2', b[1]); }
    // shell
    const sh = pos(phase, 'SH'), hp = pos(phase, 'HP'), wi = pos(phase, 'withers');
    const top = Math.min(wi[1], sh[1]) - 16, x0 = hp[0] - 26, x1 = sh[0] + 30;
    setShell(torso, `M${x0},${hp[1] - 22} Q${(x0 + x1) / 2},${top - 8} ${x1},${top} Q${x1 + 18},${sh[1] + 4} ${x1 - 6},${sh[1] + 26} L${x0 + 8},${hp[1] + 24} Q${x0 - 14},${hp[1] + 4} ${x0},${hp[1] - 22}Z`);
    const hb = pos(phase, 'head_base'), no = pos(phase, 'nose');
    setShell(head, capsule(hb, no, 17));
    [[LEGS[0], legShellsFar.slice(0, 2)], [LEGS[1], legShellsFar.slice(2)], [LEGS[2], legShellsNear.slice(0, 2)], [LEGS[3], legShellsNear.slice(2)]].forEach(([leg, sh2]) => {
      setShell(sh2[0], capsule(pos(phase, leg[0]), pos(phase, leg[1]), 11));
      setShell(sh2[1], capsule(pos(phase, leg[1]), pos(phase, leg[2]), 8));
    });
    motors.forEach((m, i) => { const p = pos(phase, m.n); m.g.setAttribute('transform', `translate(${p[0]},${p[1]})`); m.rotor.setAttribute('transform', `rotate(${phase * 720 * (i % 2 ? -1 : 1)})`); });
    k9.update((n) => pos(phase, n), GROUND);
  }
  function drawTraces(upTo) {
    PAWS.forEach((p, k) => {
      const pts = [];
      const n = Math.max(1, Math.round(upTo * N));
      for (let i = 0; i <= n; i++) { const q = at(i / N, p); pts.push(q[0].toFixed(1) + ',' + (q[1] + 3).toFixed(1)); }
      traces[k].setAttribute('points', pts.join(' '));
    });
  }

  // ---------- timeline ----------
  let stage = -1, frozenFrame = 0;
  const setStage = (s) => { if (s === stage) return; stage = s; caps.forEach((c, i) => c.classList.toggle('on', i === s)); };
  const opa = (el, v) => el.setAttribute('opacity', v.toFixed(3));

  function frame(t) {
    t %= T_END;
    // 1 · video with live keypoints
    const vOn = 1 - ease(clamp((t - T_MORPH) / 0.7));
    video.style.opacity = t < 0.3 ? t / 0.3 : vOn;
    if (t < T_MORPH) {
      if (video.paused) video.play().catch(() => {});
      frozenFrame = Math.min(vk.length - 1, Math.max(0, Math.round(video.currentTime * D.video.fps)));
    } else if (!video.paused) video.pause();
    const f = frozenFrame;
    // walking phase starts at 0 when the bars appear
    const phase = t < T_WALK ? 0 : (t - T_WALK) / CYCLE_S;
    pose(phase);
    const m = ease(clamp((t - T_MORPH) / (T_SKEL - T_MORPH)));
    for (const k of kps) {
      const v = vidPt(f, k.i), target = k.inMotion ? pos(phase, k.n) : null;
      let p, o;
      if (t < T_MORPH) { p = v; o = v ? 0.25 + 0.75 * (vconf[f][k.i] / 9) : 0; }
      else if (target) { p = v ? [lerp(v[0], target[0], m), lerp(v[1], target[1], m) - Math.sin(m * Math.PI) * 40] : target; o = v ? 1 : m; }
      else { p = v; o = v ? 1 - m : 0; }
      // keypoints shrink into the bearings once the bars are in
      const r = 4.2 * (1 - 0.7 * ease(clamp((t - T_SKEL) / 0.8)));
      if (p) { k.el.setAttribute('cx', p[0]); k.el.setAttribute('cy', p[1]); }
      k.el.setAttribute('r', r);
      opa(k.el, t > T_WALK + 0.4 ? Math.max(0, o * (1 - (t - T_WALK - 0.4) / 0.4)) : o);
    }
    const skel = clamp((t - T_SKEL + 0.5) / 0.5) * (1 - clamp((t - T_WALK) / 0.6));
    opa(sticks, skel);
    const mod = clamp((t - T_SKEL) / 0.8);
    opa(grid, mod);
    gridV.setAttribute('transform', `translate(${-((phase * D.gait.stride_length_m * S) % 40)},0)`);
    // robot
    const rb = clamp((t - T_ROBOT) / 0.6);
    // dissolve everything back to the video at the end
    const out = 1 - clamp((t - T_HOLD) / (T_END - T_HOLD));
    // last sequence: the futuristic robot dog takes over from the shell robot
    const kk = ease(clamp((t - T_K9) / 0.9));
    opa(model, mod * out * (1 - 0.55 * rb) * (1 - kk));
    opa(traceG, clamp((t - T_WALK) / 0.3) * out * (1 - 0.6 * kk));
    if (t >= T_WALK) drawTraces(Math.min(1, (t - T_WALK) / CYCLE_S)); else drawTraces(0);
    opa(robotBack, rb * out * (1 - kk)); opa(robotFront, rb * out * (1 - kk));
    opa(k9.g, kk * out);
    setStage(t < T_MORPH + 0.6 ? 0 : t < T_ROBOT ? 1 : 2);
  }

  if (reduced) {
    // a single key frame: the real kinematic model mid-stride with its foot traces
    video.style.display = 'none';
    pose(0.35); drawTraces(1);
    opa(model, 1); opa(grid, 1); opa(traceG, 1); kps.forEach((k) => opa(k.el, 0));
    setStage(1);
    return;
  }
  loop($('#hero-canvas'), frame);
}
