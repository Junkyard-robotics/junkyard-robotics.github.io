// Hero, last sequence: a futuristic robot dog (after the K9-01 concept) dressed over the same fitted
// skeleton, so it walks with the real dog's gait. White panelled shells, black hubs with glowing orange
// rings, a segmented neck and tail, an angled visor head. Drawing only: side view, x forward → right.
import { svg } from './util.js';

const WHITE = 'url(#k9-white)', DARK = 'url(#k9-dark)', ORANGE = '#F37321';

export function buildK9(root, defs, LEGS) {
  // ---- paints ----
  const lg = (id, stops, x2 = 0, y2 = 1) => { const g = svg('linearGradient', { id, x1: 0, y1: 0, x2, y2 }, defs); stops.forEach(([o, c]) => svg('stop', { offset: o, 'stop-color': c }, g)); };
  lg('k9-white', [[0, '#FFFFFF'], [0.55, '#F1EFEA'], [1, '#D9D6CF']]);
  lg('k9-dark', [[0, '#3A3D42'], [1, '#121315']]);
  lg('k9-pipe', [[0, '#FFB067'], [0.5, '#F37321'], [1, '#A9440B']]);
  const glow = svg('filter', { id: 'k9-glow', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
  svg('feGaussianBlur', { stdDeviation: 1.8, result: 'b' }, glow);
  const fm = svg('feMerge', {}, glow); svg('feMergeNode', { in: 'b' }, fm); svg('feMergeNode', { in: 'SourceGraphic' }, fm);

  const g = svg('g', { opacity: 0 }, root);
  const shadow = svg('ellipse', { rx: 150, ry: 6, fill: '#1F2023', opacity: 0.12 }, g);
  const back = svg('g', { opacity: 0.62 }, g);
  const tailG = svg('g', {}, g);
  const bodyG = svg('g', {}, g);
  const front = svg('g', {}, g);
  const neckG = svg('g', {}, g);
  const headG = svg('g', {}, g);

  // ---- legs: three tapered panels, small hubs, a foot ----
  const panel = (p, fill, stroke = '#B9B6AE') => svg('path', { fill, stroke, 'stroke-width': 0.8, 'stroke-linejoin': 'round' }, p);
  const legs = LEGS.map((leg, i) => {
    const p = i < 2 ? back : front;
    const parts = {
      upper: panel(p, WHITE), upStripe: svg('path', { stroke: ORANGE, 'stroke-width': 1.8, 'stroke-linecap': 'round', fill: 'none' }, p),
      mid: panel(p, WHITE), midStrip: svg('path', { stroke: '#1C1D20', 'stroke-width': 2.4, 'stroke-linecap': 'round', fill: 'none' }, p),
      low: panel(p, DARK, '#000'), lowAccent: svg('path', { stroke: ORANGE, 'stroke-width': 1.4, fill: 'none' }, p),
      foot: svg('g', {}, p), hubs: [hub(p, 7.5), hub(p, 6.5)],
    };
    svg('path', { d: 'M-10,1 L10,1 L8,-7 L-3,-9 L-8,-5 Z', fill: DARK }, parts.foot);
    svg('rect', { x: -10, y: 0, width: 20, height: 3.2, rx: 1.4, fill: ORANGE }, parts.foot);
    return { leg, ...parts };
  });
  function hub(p, r, big) {
    const h = svg('g', {}, p);
    if (big) svg('circle', { r: r + 6, fill: WHITE, stroke: '#B9B6AE', 'stroke-width': 0.8 }, h);
    svg('circle', { r, fill: DARK }, h);
    svg('circle', { r: r * 0.62, fill: 'none', stroke: ORANGE, 'stroke-width': big ? 2.6 : 1.8, filter: 'url(#k9-glow)' }, h);
    svg('circle', { r: r * 0.25, fill: '#0E0F10' }, h);
    return h;
  }
  const bigHubs = { shoulder_r: hub(front, 11, true), hip_r: hub(front, 11, true) };

  // ---- body: drawn in a local frame from hip-mid (0,0) along the spine ----
  const chassis = svg('rect', { x: -18, y: -6, height: 24, rx: 8, fill: DARK }, bodyG);
  const pipes = [0, 1, 2].map((k) => svg('rect', { y: 1 + k * 5, height: 3.2, rx: 1.6, fill: 'url(#k9-pipe)' }, bodyG));
  const bellyPlate = svg('rect', { y: 6, width: 34, height: 12, rx: 3, fill: WHITE, stroke: '#B9B6AE', 'stroke-width': 0.8 }, bodyG);
  const top = svg('path', { fill: WHITE, stroke: '#B9B6AE', 'stroke-width': 0.9 }, bodyG);
  const seams = [0, 1, 2, 3].map(() => svg('line', { stroke: '#BDBAB2', 'stroke-width': 0.9 }, bodyG));
  const accent = svg('rect', { y: -31, width: 22, height: 9, rx: 2, fill: ORANGE }, bodyG);
  const sidePlate = svg('rect', { y: -20, height: 15, rx: 3, fill: WHITE, stroke: '#C9C6BE', 'stroke-width': 0.8 }, bodyG);
  const label = svg('text', { y: -10, style: 'font: 700 9px var(--mono); fill: #1F2023; letter-spacing: .04em' }, bodyG); label.textContent = 'JY-01';
  const sub = svg('text', { y: -4, style: 'font: 5px var(--mono); fill: #5E6063; letter-spacing: .08em' }, bodyG); sub.textContent = 'QUADRUPED UNIT';
  const handle = svg('rect', { y: -35, width: 12, height: 4, rx: 1.5, fill: '#1F2023' }, bodyG);

  // ---- neck: dark segments with orange rings and white plates ----
  const neckCore = svg('line', { stroke: '#1C1D20', 'stroke-width': 11, 'stroke-linecap': 'round' }, neckG);
  const neckRings = [0.2, 0.45, 0.7].map(() => svg('circle', { r: 4.2, fill: '#2A2C30', stroke: ORANGE, 'stroke-width': 1.6, filter: 'url(#k9-glow)' }, neckG));
  const neckPlates = [0.32, 0.58].map(() => svg('rect', { x: -6, y: -9, width: 12, height: 8, rx: 2, fill: WHITE, stroke: '#B9B6AE', 'stroke-width': 0.7 }, neckG));

  // ---- head: angular wedge with a black visor and an orange light ----
  const skull = svg('path', { fill: WHITE, stroke: '#B9B6AE', 'stroke-width': 0.9, 'stroke-linejoin': 'round' }, headG);
  const ear = svg('path', { fill: WHITE, stroke: '#B9B6AE', 'stroke-width': 0.8 }, headG);
  const visor = svg('path', { fill: '#141517' }, headG);
  const eye = svg('line', { stroke: ORANGE, 'stroke-width': 2.4, 'stroke-linecap': 'round', filter: 'url(#k9-glow)' }, headG);
  const jaw = svg('path', { fill: DARK }, headG);

  // ---- tail: white segments on dark joints, orange tip ----
  const tailSegs = [0, 1, 2, 3].map((k) => ({ seg: svg('line', { stroke: k === 3 ? ORANGE : '#F4F2EC', 'stroke-width': 7 - k, 'stroke-linecap': 'round' }, tailG), joint: svg('circle', { r: 3.6 - k * 0.4, fill: '#1C1D20', stroke: ORANGE, 'stroke-width': 1 }, tailG) }));

  const T = (el, x, y, a = 0) => el.setAttribute('transform', `translate(${x},${y}) rotate(${a})`);
  const deg = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
  const taper = (a, b, wa, wb) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const ex = dx / L * 3, ey = dy / L * 3; // overlap past the hubs
    return `M${a[0] - ex + nx * wa},${a[1] - ey + ny * wa} L${b[0] + ex + nx * wb},${b[1] + ey + ny * wb} L${b[0] + ex - nx * wb},${b[1] + ey - ny * wb} L${a[0] - ex - nx * wa},${a[1] - ey - ny * wa} Z`;
  };
  const along = (a, b, t, off = 0) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [a[0] + dx * t - dy / L * off, a[1] + dy * t + dx / L * off]; };
  const seg = (el, a, b) => { el.setAttribute('x1', a[0]); el.setAttribute('y1', a[1]); el.setAttribute('x2', b[0]); el.setAttribute('y2', b[1]); };

  function update(pos, groundY) {
    for (const L of legs) {
      const [s, e, w, p] = L.leg.map((n) => pos(n));
      L.upper.setAttribute('d', taper(s, e, 8.5, 6));
      const a = along(s, e, 0.2, 3), b = along(s, e, 0.7, 2.2);
      L.upStripe.setAttribute('d', `M${a[0]},${a[1]} L${b[0]},${b[1]}`);
      L.mid.setAttribute('d', taper(e, w, 5.5, 4.5));
      const c = along(e, w, 0.2), d = along(e, w, 0.78);
      L.midStrip.setAttribute('d', `M${c[0]},${c[1]} L${d[0]},${d[1]}`);
      L.low.setAttribute('d', taper(w, p, 3.8, 3.2));
      const f = along(w, p, 0.3, 2.4), h = along(w, p, 0.55, 2.4);
      L.lowAccent.setAttribute('d', `M${f[0]},${f[1]} L${h[0]},${h[1]}`);
      T(L.foot, p[0], p[1] + 3);
      T(L.hubs[0], e[0], e[1]); T(L.hubs[1], w[0], w[1]);
    }
    for (const [n, h] of Object.entries(bigHubs)) { const q = pos(n); T(h, q[0], q[1]); }
    // body
    const hp = pos('HP'), sh = pos('SH'), len = Math.hypot(sh[0] - hp[0], sh[1] - hp[1]);
    T(bodyG, hp[0], hp[1], deg(hp, sh));
    chassis.setAttribute('width', len + 34);
    pipes.forEach((p, k) => { p.setAttribute('x', 22 + k * 6); p.setAttribute('width', len - 52 - k * 10); });
    bellyPlate.setAttribute('x', len * 0.42);
    top.setAttribute('d', `M-26,-6 L-26,-24 Q-26,-32 -18,-32 L${len + 14},-32 Q${len + 26},-32 ${len + 27},-20 L${len + 27},-6 Z`);
    seams.forEach((s, k) => { const x = len * [0.18, 0.36, 0.52, 0.86][k]; s.setAttribute('x1', x); s.setAttribute('x2', x); s.setAttribute('y1', -31); s.setAttribute('y2', -7); });
    accent.setAttribute('x', -18);
    sidePlate.setAttribute('x', len * 0.52); sidePlate.setAttribute('width', len * 0.32);
    label.setAttribute('x', len * 0.56); sub.setAttribute('x', len * 0.56);
    handle.setAttribute('x', len * 0.4);
    shadow.setAttribute('cx', (hp[0] + sh[0]) / 2); shadow.setAttribute('cy', groundY + 4);
    // neck and head
    const nb = pos('neck_base'), hb = pos('head_base'), no = pos('nose');
    const n0 = [sh[0] + 14, sh[1] - 22];
    seg(neckCore, n0, hb);
    neckRings.forEach((r, k) => { const q = along(n0, hb, [0.2, 0.45, 0.7][k]); r.setAttribute('cx', q[0]); r.setAttribute('cy', q[1]); });
    neckPlates.forEach((pl, k) => { const q = along(n0, hb, [0.32, 0.58][k]); T(pl, q[0], q[1], deg(n0, hb)); });
    const hl = Math.max(34, Math.hypot(no[0] - hb[0], no[1] - hb[1]) * 0.85);
    T(headG, hb[0], hb[1], deg(hb, no) * 0.6 + 10);
    skull.setAttribute('d', `M-10,-12 L${hl * 0.55},-14 L${hl},-5 L${hl + 3},3 L${hl * 0.5},9 L-8,10 Q-14,0 -10,-12 Z`);
    ear.setAttribute('d', `M-4,-12 L4,-24 L12,-13 Z`);
    visor.setAttribute('d', `M${hl * 0.42},-3 L${hl + 1},-2 L${hl + 3},3 L${hl * 0.45},5 Z`);
    eye.setAttribute('x1', hl * 0.62); eye.setAttribute('y1', 0.6); eye.setAttribute('x2', hl * 0.86); eye.setAttribute('y2', 0.9);
    jaw.setAttribute('d', `M${hl * 0.1},8 L${hl * 0.7},7 L${hl * 0.5},13 L${hl * 0.05},12 Z`);
    // tail: from the rear of the body, following the real tail's direction
    const tb = pos('tail_base'), tt = pos('tail_tip'), t0 = [hp[0] - 24, hp[1] - 20];
    const dir = [tt[0] - tb[0], tt[1] - tb[1]], tl = Math.hypot(...dir) || 1, ux = dir[0] / tl, uy = Math.min(dir[1] / tl, -0.35);
    let prev = t0;
    tailSegs.forEach((s, k) => { const nx = [prev[0] + ux * 17, prev[1] + uy * 17 - k * 2]; seg(s.seg, prev, nx); s.joint.setAttribute('cx', prev[0]); s.joint.setAttribute('cy', prev[1]); prev = nx; });
  }
  return { g, update };
}
