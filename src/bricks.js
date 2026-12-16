// The brick wall renders from /bricks.json (one source for people and agents). Each brick has a
// small SVG micro-animation driven by a shared rAF loop that only ticks bricks currently on screen.
import { $, $$, svg, clamp, lerp, ease, reduced, once, loadLibrary } from './util.js';

const C = { ink: '#1F2023', bar: '#C4C4C1', inset: '#6F7378', gold: '#D4A72C', rim: '#1A1A1A', trace: '#F39A33', muted: '#6B6D70', red: '#D2452B', green: '#2E9E5B', blue: '#3A6FD8' };
const VB = '0 0 160 96';

// ---- tiny drawing kit ----
function Bar(p, w = 7) {
  const g = svg('g', {}, p), b = svg('rect', { y: -w / 2, height: w, rx: w / 2, fill: C.bar, stroke: '#8A8D90', 'stroke-width': 1 }, g), i = svg('rect', { y: -w / 5, height: w / 2.5, rx: w / 5, fill: C.inset }, g);
  return (a, c) => { const L = Math.hypot(c[0] - a[0], c[1] - a[1]), ang = Math.atan2(c[1] - a[1], c[0] - a[0]) * 57.2958; g.setAttribute('transform', `translate(${a[0]},${a[1]}) rotate(${ang})`); b.setAttribute('x', -w / 2); b.setAttribute('width', L + w); i.setAttribute('x', w * 0.7); i.setAttribute('width', Math.max(0, L - w * 1.4)); };
}
function Brg(p, r = 5) { const g = svg('g', {}, p); svg('circle', { r, fill: C.rim }, g); svg('circle', { r: r * 0.6, fill: C.gold }, g); return (q) => g.setAttribute('transform', `translate(${q[0]},${q[1]})`); }
const at = (el, o) => { for (const k in o) el.setAttribute(k, o[k]); };
const polar = (c, r, a) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
function gearPath(r, n, depth = 3.2) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, s = Math.PI / n;
    const pts = [[r - depth, a0 - s * 0.5], [r, a0 - s * 0.25], [r, a0 + s * 0.25], [r - depth, a0 + s * 0.5]];
    d += pts.map(([rr, a], k) => `${i === 0 && k === 0 ? 'M' : 'L'}${(rr * Math.cos(a)).toFixed(2)},${(rr * Math.sin(a)).toFixed(2)}`).join('');
  }
  return d + 'Z';
}

const A = {
  joint(s) {
    svg('line', { x1: 92, x2: 152, y1: 60, y2: 60, stroke: C.muted, 'stroke-width': 2 }, s);
    svg('text', { x: 18, y: 90 }, s).textContent = 'revolute';
    svg('text', { x: 100, y: 90 }, s).textContent = 'prismatic';
    const b = Bar(s), j = Brg(s), blk = svg('rect', { width: 22, height: 14, y: 53, rx: 3, fill: C.bar, stroke: C.inset }, s);
    return (t) => { const a = -Math.PI / 2 + 0.6 * Math.sin(t * 2); b([40, 62], polar([40, 62], 36, a)); j([40, 62]); blk.setAttribute('x', 111 + 16 * Math.sin(t * 2 + 1)); };
  },
  synthesis(s) {
    svg('ellipse', { cx: 104, cy: 44, rx: 36, ry: 18, fill: 'none', stroke: C.trace, 'stroke-dasharray': '3 3', 'stroke-width': 1.5 }, s);
    const tr = svg('polyline', { fill: 'none', stroke: C.ink, 'stroke-width': 1.3 }, s), b1 = Bar(s, 6), b2 = Bar(s, 6), j0 = Brg(s, 4), j1 = Brg(s, 4), tip = svg('circle', { r: 3, fill: C.trace }, s);
    return (t) => {
      const m = ease(clamp((t % 7) / 5)), rx = lerp(14, 36, m), ry = lerp(30, 18, m), cx = lerp(92, 104, m);
      const a = t * 1.8, P = [cx + rx * Math.cos(a), 44 + ry * Math.sin(a)], O = [28, 74], K = polar(O, 18, a);
      b1(O, K); b2(K, P); j0(O); j1(K); at(tip, { cx: P[0], cy: P[1] });
      const pts = []; for (let k = 0; k <= 40; k++) { const u = (k / 40) * Math.PI * 2; pts.push(`${cx + rx * Math.cos(u)},${44 + ry * Math.sin(u)}`); }
      tr.setAttribute('points', pts.join(' '));
    };
  },
  motor(s) {
    svg('rect', { x: 10, y: 28, width: 44, height: 40, rx: 6, fill: '#2C3038' }, s);
    svg('rect', { x: 54, y: 44, width: 10, height: 8, fill: C.inset }, s);
    const rot = svg('g', {}, s); svg('circle', { r: 12, fill: C.gold, stroke: C.rim, 'stroke-width': 2 }, rot); svg('line', { x1: 0, y1: 0, x2: 0, y2: -10, stroke: C.rim, 'stroke-width': 2.5 }, rot);
    svg('path', { d: 'M86 14 V82 H154', class: 'st', 'stroke-width': 1.2 }, s);
    svg('text', { x: 72, y: 20 }, s).textContent = 'τ'; svg('text', { x: 140, y: 94 }, s).textContent = 'ω';
    const curve = svg('path', { d: 'M86 22 L146 82', stroke: C.trace, 'stroke-width': 2, fill: 'none', 'stroke-dasharray': 90 }, s), pt = svg('circle', { r: 3.5, fill: C.trace }, s);
    return (t) => { const u = (Math.sin(t * 0.9) + 1) / 2; rot.setAttribute('transform', `translate(32,48) rotate(${t * 360 * (0.3 + u)})`); curve.setAttribute('stroke-dashoffset', 90 * (1 - clamp(t / 2))); at(pt, { cx: 86 + 60 * u, cy: 22 + 60 * u }); };
  },
  gears(s) {
    const g1 = svg('path', { d: gearPath(15, 10), fill: C.gold, stroke: C.rim, 'stroke-width': 1.5 }, s), g2 = svg('path', { d: gearPath(30, 20), fill: C.bar, stroke: C.inset, 'stroke-width': 1.5 }, s);
    svg('circle', { cx: 52, cy: 48, r: 3, fill: C.rim }, s); svg('circle', { cx: 97, cy: 48, r: 4, fill: C.rim }, s);
    return (t) => { const a = t * 160; g1.setAttribute('transform', `translate(52,48) rotate(${a})`); g2.setAttribute('transform', `translate(97,48) rotate(${-a / 2 + 9})`); };
  },
  bearing(s) {
    svg('circle', { cx: 44, cy: 48, r: 32, fill: C.bar, stroke: C.inset, 'stroke-width': 1.5 }, s); svg('circle', { cx: 44, cy: 48, r: 25, fill: '#E9E6DE' }, s);
    const balls = svg('g', {}, s); for (let i = 0; i < 9; i++) svg('circle', { cx: 21.5 * Math.cos(i * 0.698), cy: 21.5 * Math.sin(i * 0.698), r: 4.5, fill: '#8A8D90', stroke: C.rim }, balls);
    const inner = svg('g', {}, s); svg('circle', { r: 17, fill: C.gold, stroke: C.rim, 'stroke-width': 2 }, inner); svg('circle', { r: 8, fill: '#E9E6DE' }, inner); svg('rect', { x: -1.5, y: -17, width: 3, height: 6, fill: C.rim }, inner);
    svg('rect', { x: 100, y: 62, width: 52, height: 26, fill: C.bar, stroke: C.inset }, s);
    const screw = svg('g', {}, s); svg('rect', { x: -10, y: -6, width: 20, height: 6, rx: 1.5, fill: C.rim }, screw); svg('rect', { x: -4, y: 0, width: 8, height: 34, fill: '#8A8D90' }, screw);
    const th = svg('g', {}, screw); for (let i = 0; i < 7; i++) svg('line', { x1: -4, x2: 4, y1: 4 + i * 4.5, y2: 6 + i * 4.5, stroke: C.rim, 'stroke-width': 1 }, th);
    return (t) => { inner.setAttribute('transform', `translate(44,48) rotate(${t * 120})`); balls.setAttribute('transform', `translate(44,48) rotate(${t * 60})`); const d = (t % 4) / 3; screw.setAttribute('transform', `translate(126,${30 + 26 * ease(clamp(d))})`); th.setAttribute('transform', `translate(0,${((t * 12) % 4.5)})`); };
  },
  sensor(s) {
    const rings = [0, 1, 2].map(() => svg('circle', { cx: 80, cy: 52, fill: 'none', stroke: C.trace, 'stroke-width': 2 }, s));
    svg('rect', { x: 70, y: 44, width: 20, height: 16, rx: 3, fill: '#2C3038' }, s); svg('circle', { cx: 80, cy: 52, r: 4, fill: C.gold }, s);
    return (t) => rings.forEach((r, i) => { const u = ((t * 0.6 + i / 3) % 1); at(r, { r: 10 + u * 44, opacity: 1 - u }); });
  },
  material(s) {
    const smp = svg('path', { fill: C.bar, stroke: C.inset, 'stroke-width': 1.2 }, s);
    svg('path', { d: 'M92 12 V84 H154', class: 'st', 'stroke-width': 1.2 }, s);
    const curve = svg('polyline', { fill: 'none', stroke: C.trace, 'stroke-width': 2 }, s);
    svg('text', { x: 96, y: 22 }, s).textContent = 'σ'; svg('text', { x: 144, y: 94 }, s).textContent = 'ε';
    return (t) => {
      const u = ease(clamp((t % 4.5) / 3.5)), L = 20 + 14 * u, n = 6 - 1.8 * u;
      smp.setAttribute('d', `M${44 - L - 12},30 h12 v${18 - n} h${2 * L} v${-18 + n} h12 v36 h-12 v${-18 + n} h${-2 * L} v${18 - n} h-12 Z`);
      const pts = []; for (let k = 0; k <= 30 * u; k++) { const e = k / 30; pts.push(`${92 + e * 60},${84 - (e < 0.3 ? e * 200 : 60 + (e - 0.3) * 20)}`); }
      curve.setAttribute('points', pts.join(' '));
    };
  },
  beam(s) {
    svg('rect', { x: 8, y: 14, width: 10, height: 70, fill: 'url(#bh)' }, s);
    const beam = svg('path', { fill: C.bar, stroke: C.inset, 'stroke-width': 1.2 }, s), arr = svg('path', { fill: C.red }, s), lbl = svg('text', { x: 64, y: 92 }, s);
    return (t) => {
      const thick = Math.floor(t / 3.5) % 2 === 1, h = thick ? 16 : 6, f = ease(clamp((t % 3.5) / 1.4)), d = (thick ? 2 : 22) * f;
      beam.setAttribute('d', `M18 ${44 - h / 2} Q90 ${44 - h / 2} 150 ${44 - h / 2 + d} L150 ${44 + h / 2 + d} Q90 ${44 + h / 2} 18 ${44 + h / 2} Z`);
      arr.setAttribute('d', `M146 ${10 + d} h8 v${18 - h / 2} h5 l-9 10 l-9 -10 h5 z`);
      lbl.textContent = thick ? 'thicker: barely moves' : 'thin: bends';
    };
  },
  features(s) {
    const base = svg('path', { fill: C.bar, stroke: C.inset, 'stroke-width': 1.5 }, s), rib = svg('path', { d: 'M40 70 L40 34 L76 70 Z', fill: '#B0B0AD', stroke: C.inset }, s);
    const holes = [100, 124, 148].map((x) => svg('circle', { cx: x - 8, cy: 77, r: 0, fill: '#E9E6DE', stroke: C.inset }, s));
    const lbl = svg('text', { x: 10, y: 14 }, s);
    return (t) => {
      const u = t % 8, fr = 16 * ease(clamp(u / 1.5));
      base.setAttribute('d', `M20 84 V${20 + fr} Q20 20 ${20 + fr} 20 H40 V70 H150 V84 Z`);
      rib.setAttribute('opacity', ease(clamp((u - 2) / 1)));
      holes.forEach((h, i) => h.setAttribute('r', 4.5 * ease(clamp((u - 3.6 - i * 0.6) / 0.5))));
      lbl.textContent = u < 2 ? '+ fillet' : u < 3.6 ? '+ rib' : '+ holes';
    };
  },
  printer(s) {
    svg('rect', { x: 20, y: 86, width: 120, height: 4, fill: C.inset }, s);
    const layers = svg('g', {}, s), head = svg('g', {}, s);
    svg('rect', { x: -10, y: -20, width: 20, height: 14, rx: 2, fill: '#2C3038' }, head); svg('path', { d: 'M-4 -6 L4 -6 L0 0 Z', fill: C.gold }, head);
    svg('line', { x1: 0, x2: 160, y1: 0, y2: 0, stroke: C.muted }, svg('g', {}, s));
    let shown = -1;
    return (t) => {
      const per = 0.9, u = t % (per * 12), n = Math.floor(u / per), x = (u % per) / per, dir = n % 2 ? 1 - x : x;
      if (n !== shown) { layers.replaceChildren(); for (let i = 0; i < n; i++) svg('rect', { x: 46 + i * 1.2, y: 82 - i * 5, width: 68 - i * 2.4, height: 4.6, rx: 2, fill: i % 2 ? C.gold : '#E2B94A' }, layers); shown = n; }
      head.setAttribute('transform', `translate(${46 + n * 1.2 + dir * (68 - n * 2.4)},${82 - n * 5})`);
    };
  },
  tolerance(s) {
    svg('rect', { x: 20, y: 24, width: 70, height: 50, rx: 4, fill: C.bar, stroke: C.inset }, s);
    const gap = svg('circle', { cx: 55, cy: 49, r: 16, fill: '#E9E6DE', stroke: C.trace, 'stroke-width': 2 }, s);
    svg('circle', { cx: 55, cy: 49, r: 12.5, fill: C.gold, stroke: C.rim, 'stroke-width': 1.5 }, s);
    const nums = ['1 frame', '2 shaft', '3 cover'].map((txt, i) => { const g = svg('g', {}, s); svg('circle', { cx: 112, cy: 26 + i * 22, r: 7, fill: C.ink }, g); const tt = svg('text', { x: 109, y: 29 + i * 22 }, g); tt.textContent = i + 1; tt.setAttribute('fill', '#fff'); const l = svg('text', { x: 123, y: 29 + i * 22 }, g); l.textContent = txt.slice(2); return g; });
    return (t) => { const u = t % 6; gap.setAttribute('stroke-opacity', u < 2.5 ? (Math.sin(t * 8) > 0 ? 1 : 0.15) : 0.15); nums.forEach((n, i) => n.setAttribute('opacity', clamp((u - 2.6 - i * 0.7) / 0.3))); };
  },
  crack(s) {
    const part = svg('path', { fill: C.bar, stroke: C.inset, 'stroke-width': 1.5 }, s), cr = svg('polyline', { points: '36,64 42,58 39,53 46,46 44,40', fill: 'none', stroke: C.red, 'stroke-width': 2.5, 'stroke-dasharray': 40 }, s);
    const card = svg('g', {}, s); svg('rect', { x: 92, y: 18, width: 60, height: 56, rx: 6, fill: '#fff', stroke: C.ink }, card);
    svg('text', { x: 98, y: 34 }, card).textContent = 'RULE';
    const l1 = svg('text', { x: 98, y: 50 }, card), l2 = svg('text', { x: 98, y: 62 }, card); l1.textContent = 'sharp corner:'; l2.textContent = 'add fillet';
    return (t) => {
      const u = t % 7, fixed = u > 4.4, r = fixed ? 18 : 1;
      part.setAttribute('d', `M14 84 V14 H34 V${66 - r} Q34 66 ${34 + r} 66 H82 V84 Z`);
      cr.setAttribute('stroke-dashoffset', 40 * (1 - clamp(u / 1.5))); cr.setAttribute('opacity', fixed ? 0 : 1);
      const k = clamp((u - 2) / 0.6); card.setAttribute('transform', `translate(122,46) scale(${k},1) translate(-122,-46)`); card.setAttribute('opacity', k);
    };
  },
  workspace(s) {
    const area = svg('path', { fill: C.trace, 'fill-opacity': 0.18, stroke: C.trace, 'stroke-width': 1 }, s), b1 = Bar(s, 6), b2 = Bar(s, 6), j0 = Brg(s, 5), j1 = Brg(s, 4);
    const O = [80, 86], r1 = 38, r2 = 30;
    return (t) => {
      const u = (t % 6) / 6, sw = Math.PI * ease(clamp(u * 1.4)), a = Math.PI + sw, e = 0.9 * Math.sin(t * 2.2);
      const K = polar(O, r1, a), P = polar(K, r2, a + e);
      b1(O, K); b2(K, P); j0(O); j1(K);
      const ro = r1 + r2, ri = Math.abs(r1 - r2) + 10, s0 = Math.PI, s1 = Math.PI + Math.max(0.01, sw);
      const p = (r, q) => polar(O, r, q).map((v) => v.toFixed(1)).join(',');
      area.setAttribute('d', `M${p(ri, s0)} L${p(ro, s0)} A${ro},${ro} 0 0 1 ${p(ro, s1)} L${p(ri, s1)} A${ri},${ri} 0 0 0 ${p(ri, s0)}Z`);
    };
  },
  torque(s) {
    const b1 = Bar(s), b2 = Bar(s), j0 = Brg(s, 6), j1 = Brg(s, 5);
    const t1 = svg('rect', { x: 112, width: 12, fill: C.trace }, s), t2 = svg('rect', { x: 134, width: 12, fill: C.gold }, s);
    svg('line', { x1: 106, x2: 152, y1: 84, y2: 84, stroke: C.muted }, s);
    svg('text', { x: 110, y: 94 }, s).textContent = 'hip  knee';
    return (t) => {
      const a = Math.PI / 2 + 0.45 * Math.sin(t * 2.4), k = 0.5 + 0.4 * Math.sin(t * 2.4 - 1.2), O = [52, 14], K = polar(O, 36, a), F = polar(K, 34, a + k);
      b1(O, K); b2(K, F); j0(O); j1(K);
      const h1 = 20 + 50 * Math.abs(Math.cos(t * 2.4)), h2 = 14 + 40 * Math.abs(Math.sin(t * 2.4 - 0.6));
      at(t1, { y: 84 - h1, height: h1 }); at(t2, { y: 84 - h2, height: h2 });
    };
  },
  fem(s) {
    const tris = [], cols = ['#3A6FD8', '#3FA7C9', '#5BBF7A', '#E3C443', '#F08A2E', '#D2452B'];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) {
      const x = 14 + i * 15, y = 18 + j * 15;
      if (i > 3 && j < 2) continue; // an L-shaped part
      for (const tr of [[[x, y], [x + 15, y], [x, y + 15]], [[x + 15, y], [x + 15, y + 15], [x, y + 15]]]) {
        const cx = (tr[0][0] + tr[1][0] + tr[2][0]) / 3, cy = (tr[0][1] + tr[1][1] + tr[2][1]) / 3;
        tris.push({ el: svg('polygon', { points: tr.map((p) => p.join(',')).join(' '), fill: '#E9E6DE', stroke: '#8A8D90', 'stroke-width': 0.6 }, s), d: Math.hypot(cx - 74, cy - 48), k: (i * 4 + j) / 36 });
      }
    }
    svg('path', { d: 'M150 40 v-24 h4 v24 h4 l-6 8 l-6 -8 z', fill: C.red, transform: 'translate(-6,0)' }, s);
    return (t) => {
      const u = t % 6;
      for (const tr of tris) {
        const mesh = clamp((u - tr.k * 1.2) / 0.2), heat = clamp((u - 1.6) / 2.4);
        const v = clamp(1 - tr.d / (20 + 90 * heat)), c = heat > 0 ? cols[Math.min(5, Math.floor(v * 6))] : '#E9E6DE';
        tr.el.setAttribute('opacity', mesh); tr.el.setAttribute('fill', c);
      }
    };
  },
  fatigue(s) {
    svg('rect', { x: 10, y: 30, width: 76, height: 36, rx: 4, fill: C.bar, stroke: C.inset }, s);
    const cr = svg('path', { fill: 'none', stroke: C.red, 'stroke-width': 2 }, s), cnt = svg('text', { x: 10, y: 20 }, s);
    const glow = svg('circle', { cx: 124, cy: 52, r: 30, fill: 'url(#bg)' }, s);
    svg('rect', { x: 108, y: 36, width: 32, height: 32, rx: 5, fill: '#2C3038' }, s);
    return (t) => { const u = (t % 8) / 8; cnt.textContent = `cycles ${Math.floor(u * 2e6).toLocaleString('en')}`; cr.setAttribute('d', `M48 66 L${48 + 4 * u} ${66 - 26 * u} L${46 - 3 * u} ${66 - 32 * u}`); glow.setAttribute('opacity', 0.4 + 0.5 * (0.5 + 0.5 * Math.sin(t * 2))); };
  },
  optimize(s) {
    const cells = [];
    for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) {
      const x = 16 + i * 8, y = 14 + j * 8, cx = x + 4, cy = y + 4;
      // material that stays: two struts from the supports to the load and a top chord
      const keep = Math.min(Math.abs(cy - (18 + (cx - 16) * 0.48)), Math.abs(cy - (78 - (cx - 16) * 0.3)), j === 0 ? 0 : 99, i === 15 ? 0 : 99) < 6;
      cells.push({ el: svg('rect', { x, y, width: 7.4, height: 7.4, rx: 1.5, fill: C.bar }, s), keep, k: ((i * 7 + j * 13) % 17) / 17 });
    }
    return (t) => { const u = (t % 7) / 5; for (const c of cells) c.el.setAttribute('opacity', c.keep ? 1 : 1 - clamp((u - c.k * 0.8) / 0.2)); };
  },
  graph(s) {
    const N = [[22, 48], [62, 20], [62, 76], [102, 48], [140, 22], [140, 74]], E = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5]];
    const es = E.map(([a, b]) => svg('line', { x1: N[a][0], y1: N[a][1], x2: N[b][0], y2: N[b][1], stroke: C.ink, 'stroke-width': 1.5, 'stroke-dasharray': 60 }, s));
    N.forEach((p, i) => svg('rect', { x: p[0] - 9, y: p[1] - 7, width: 18, height: 14, rx: 3, fill: i === 3 ? C.gold : '#fff', stroke: C.ink, 'stroke-width': 1.3 }, s));
    return (t) => { const u = t % 5; es.forEach((e, i) => { e.setAttribute('stroke-dashoffset', 60 * (1 - clamp((u - i * 0.4) / 0.6))); e.setAttribute('stroke', i === 2 && u > 3 && Math.sin(t * 7) > 0 ? '#E0A100' : C.ink); }); };
  },
  param(s) {
    const part = svg('rect', { y: 30, height: 30, rx: 8, fill: C.bar, stroke: C.inset, 'stroke-width': 1.5 }, s);
    const p1 = svg('circle', { cy: 45, r: 6, fill: C.trace, stroke: C.rim, 'stroke-width': 1.5 }, s), p2 = svg('circle', { cy: 45, r: 6, fill: C.trace, stroke: C.rim, 'stroke-width': 1.5 }, s);
    const dim = svg('line', { y1: 20, y2: 20, stroke: C.ink, 'marker-start': 'url(#ar)', 'marker-end': 'url(#ar)' }, s), lab = svg('text', { y: 16 }, s);
    svg('line', { x1: 30, x2: 130, y1: 82, y2: 82, stroke: C.muted, 'stroke-width': 3, 'stroke-linecap': 'round' }, s);
    const knob = svg('circle', { cy: 82, r: 6, fill: '#fff', stroke: C.ink, 'stroke-width': 2 }, s);
    return (t) => { const u = 0.5 + 0.5 * Math.sin(t * 1.3), L = 60 + 70 * u, x0 = 80 - L / 2; at(part, { x: x0, width: L }); at(p1, { cx: x0 + 10 }); at(p2, { cx: x0 + L - 10 }); at(dim, { x1: x0, x2: x0 + L }); at(lab, { x: 70 }); lab.textContent = `${Math.round(40 + 60 * u)} mm`; at(knob, { cx: 30 + 100 * u }); };
  },
  evidence(s) {
    const recs = [];
    for (let i = 0; i < 9; i++) { const g = svg('g', {}, s); const fail = i === 2 || i === 6; svg('rect', { width: 50, height: 8, rx: 2, fill: fail ? '#F1C3B8' : '#fff', stroke: fail ? C.red : C.ink, 'stroke-width': 1 }, g); svg('line', { x1: 5, x2: fail ? 22 : 34, y1: 4, y2: 4, stroke: fail ? C.red : C.muted, 'stroke-width': 1.5 }, g); recs.push(g); }
    return (t) => { const u = t % 7; recs.forEach((g, i) => { const k = ease(clamp((u - i * 0.55) / 0.45)); g.setAttribute('transform', `translate(${55 + (i % 2) * 6},${lerp(-12, 82 - i * 8.6, k)})`); g.setAttribute('opacity', k); }); };
  },
  patterns(s) {
    // parallelogram linkage: the platform stays level while it moves
    const g0 = [40, 82], g1 = [76, 82];
    svg('line', { x1: 26, x2: 92, y1: 86, y2: 86, stroke: C.ink, 'stroke-width': 2 }, s);
    const b1 = Bar(s, 6), b2 = Bar(s, 6), plat = svg('rect', { width: 64, height: 9, rx: 3, fill: C.gold, stroke: C.rim, 'stroke-width': 1.3 }, s), j = [Brg(s, 4), Brg(s, 4), Brg(s, 4), Brg(s, 4)];
    const lvl = svg('text', { x: 108, y: 30 }, s); lvl.textContent = 'stays';
    const lvl2 = svg('text', { x: 108, y: 41 }, s); lvl2.textContent = 'level';
    return (t) => { const a = -Math.PI / 2 + 0.55 * Math.sin(t * 1.4), p1 = polar(g0, 48, a), p2 = polar(g1, 48, a); b1(g0, p1); b2(g1, p2); at(plat, { x: p1[0] - 14, y: p1[1] - 13 }); j[0](g0); j[1](g1); j[2](p1); j[3](p2); };
  },
  grammar(s) {
    // a small robot graph grows node by node as rules fire
    const N = [[20, 48, 'body'], [60, 22, 'hip'], [60, 74, 'hip'], [100, 22, 'leg'], [100, 74, 'leg'], [140, 22, 'foot'], [140, 74, 'foot']], E = [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 6]];
    const es = E.map(([a, b]) => svg('line', { x1: N[a][0], y1: N[a][1], x2: N[b][0], y2: N[b][1], stroke: C.ink, 'stroke-width': 1.4 }, s));
    const ns = N.map(([x, y, l], i) => { const g = svg('g', { transform: `translate(${x},${y})` }, s); svg('circle', { r: 8, fill: i ? '#fff' : C.gold, stroke: C.ink, 'stroke-width': 1.3 }, g); const tx = svg('text', { y: 19, 'text-anchor': 'middle' }, g); tx.textContent = l; return g; });
    const rule = svg('text', { x: 80, y: 52, 'text-anchor': 'middle', style: `fill:${C.trace};font-size:13px` }, s); rule.textContent = '⇒';
    return (t) => { const u = (t % 7) / 0.8; ns.forEach((g, i) => g.setAttribute('opacity', i === 0 || u > i ? 1 : 0.08)); es.forEach((e, i) => e.setAttribute('opacity', u > i + 1 ? 1 : 0.08)); const k = Math.floor(u); rule.setAttribute('opacity', k >= 1 && k <= 6 && u - k < 0.4 ? 1 : 0); if (k >= 1 && k <= 6) { at(rule, { x: N[k][0] - 18, y: N[k][1] - 10 }); } };
  },
  codesign(s) {
    // the motor ripple in miniature: one change travels round the robot and back
    const O = [80, 48], R = 34, n = 7;
    svg('circle', { cx: O[0], cy: O[1], r: R, fill: 'none', stroke: C.muted, 'stroke-width': 1, 'stroke-dasharray': '2 3' }, s);
    const ring = svg('circle', { cx: O[0], cy: O[1], fill: 'none', stroke: C.trace, 'stroke-width': 2 }, s);
    const motor = svg('circle', { cx: O[0], cy: O[1], fill: '#2C3038', stroke: C.gold, 'stroke-width': 2 }, s);
    const dots = Array.from({ length: n }, (_, i) => { const p = polar(O, R, -Math.PI / 2 + (i / n) * Math.PI * 2); return svg('circle', { cx: p[0], cy: p[1], r: 4.5, fill: '#fff', stroke: C.ink, 'stroke-width': 1.2 }, s); });
    return (t) => { const u = t % 5, k = Math.floor(u / 0.5); at(motor, { r: 8 + 3 * clamp(u / 0.4) }); at(ring, { r: R * clamp(u / 0.6), opacity: 1 - clamp((u - 0.6) / 0.6) }); dots.forEach((d, i) => d.setAttribute('fill', k > i ? C.trace : '#fff')); };
  },
  decompose(s) {
    // a request splits into tagged requirements, plus the questions the agent must ask
    const bar = svg('rect', { x: 14, y: 12, width: 132, height: 16, rx: 8, fill: '#fff', stroke: C.ink, 'stroke-width': 1.2 }, s);
    svg('line', { x1: 24, x2: 120, y1: 20, y2: 20, stroke: C.muted, 'stroke-width': 3, 'stroke-linecap': 'round' }, s);
    const chips = [[14, 46, 'mass'], [62, 46, 'load'], [106, 46, 'terrain'], [14, 70, 'task'], [62, 70, '?'], [106, 70, '?']].map(([x, y, l], i) => { const g = svg('g', {}, s); svg('rect', { width: 40, height: 16, rx: 8, fill: i > 3 ? '#FBE3A6' : '#fff', stroke: i > 3 ? '#B07D00' : C.ink, 'stroke-width': 1.1, 'stroke-dasharray': i > 3 ? '3 2' : null }, g); const tx = svg('text', { x: 20, y: 11.5, 'text-anchor': 'middle' }, g); tx.textContent = l; return { g, x, y }; });
    return (t) => { const u = t % 6; bar.setAttribute('opacity', 1); chips.forEach((c, i) => { const k = ease(clamp((u - 0.6 - i * 0.35) / 0.4)); c.g.setAttribute('transform', `translate(${lerp(60, c.x, k)},${lerp(12, c.y, k)})`); c.g.setAttribute('opacity', k); }); };
  },
  calib(s) {
    // measurements pull the simulated curve toward reality
    svg('path', { d: 'M14 84 H150 M14 84 V10', class: 'st', 'stroke-width': 1.2 }, s);
    const meas = []; for (let i = 0; i < 9; i++) { const x = 22 + i * 15, y = 70 - 44 * Math.sin((i / 8) * Math.PI) + (i % 2 ? 3 : -3); meas.push(svg('circle', { cx: x, cy: y, r: 2.6, fill: C.ink }, s)); }
    const sim = svg('path', { fill: 'none', stroke: C.trace, 'stroke-width': 2, 'stroke-dasharray': '4 3' }, s);
    return (t) => { const k = ease(clamp(((t % 6) - 0.5) / 3.5)), amp = lerp(22, 44, k); let d = ''; for (let i = 0; i <= 40; i++) { const x = 22 + i * 3, y = 70 - amp * Math.sin((i / 40) * Math.PI); d += (i ? 'L' : 'M') + x + ',' + y.toFixed(1); } sim.setAttribute('d', d); };
  },
  loop(s) {
    // the automated loop: requirements → design → simulate → diagnose → revise
    const O = [80, 48], R = 32, n = 5;
    svg('circle', { cx: O[0], cy: O[1], r: R, fill: 'none', stroke: C.ink, 'stroke-width': 1.3 }, s);
    const dots = Array.from({ length: n }, (_, i) => { const p = polar(O, R, -Math.PI / 2 + (i / n) * Math.PI * 2); return svg('circle', { cx: p[0], cy: p[1], r: 6, fill: '#fff', stroke: C.ink, 'stroke-width': 1.3 }, s); });
    const pulse = svg('circle', { r: 4, fill: C.trace }, s);
    return (t) => { const a = t * 1.6, p = polar(O, R, -Math.PI / 2 + a); at(pulse, { cx: p[0], cy: p[1] }); const k = Math.floor(((a / (Math.PI * 2)) % 1) * n); dots.forEach((d, i) => d.setAttribute('fill', i === k ? C.gold : '#fff')); };
  },
};

function defs(s) {
  const d = svg('defs', {}, s);
  const p = svg('pattern', { id: 'bh', width: 5, height: 5, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, d); svg('rect', { width: 1.5, height: 5, fill: '#6B6D70' }, p);
  const m = svg('marker', { id: 'ar', viewBox: '0 0 6 6', refX: 3, refY: 3, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, d); svg('path', { d: 'M0 0 L6 3 L0 6 z', fill: '#1F2023' }, m);
  const g = svg('radialGradient', { id: 'bg' }, d); svg('stop', { offset: '0', 'stop-color': '#F08A2E', 'stop-opacity': 0.9 }, g); svg('stop', { offset: '1', 'stop-color': '#F08A2E', 'stop-opacity': 0 }, g);
}

/** Builds a micro-animation into a container. Returns {el, update(t)}. */
export function microAnim(b, container) {
  if (b.animation === 'thumb' && b.image) { // a still render from the brick's own build (Scavenger)
    const img = document.createElement('img');
    img.src = b.image; img.alt = ''; img.className = 'ba'; img.loading = 'lazy'; img.style.objectFit = 'contain';
    container.appendChild(img);
    return { update() {} };
  }
  if (b.animation === 'fourbar') {
    const img = document.createElement('img');
    img.src = '/assets/lib/linkage.four_bar_crank_rocker.animated.svg'; img.alt = ''; img.className = 'ba'; img.loading = 'lazy';
    container.appendChild(img);
    return { update() {} };
  }
  const s = svg('svg', { viewBox: VB, class: 'ba', 'aria-hidden': 'true' }, container);
  defs(s);
  const update = (A[b.animation] || A.graph)(s);
  update(reduced ? 3.2 : 0);
  return { update };
}

// one shared loop for every visible micro-animation on the page (bricks and capability tiles)
const running = new Set();
let ticking = false;
export function track(el, anim) {
  if (reduced) return;
  const entry = { anim, t: Math.random() * 3 };
  new IntersectionObserver(([e]) => { e.isIntersecting ? running.add(entry) : running.delete(entry); el.classList.toggle('run', e.isIntersecting); }, { rootMargin: '-5% 0px' }).observe(el);
  if (ticking) return;
  ticking = true;
  let last = performance.now();
  const tick = (now) => {
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;
    if (!document.hidden) for (const e of running) { e.t += dt; e.anim.update(e.t); }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
let bricksData;
export const loadBricks = () => (bricksData ||= fetch('/bricks.json').then((r) => r.json()));

export async function initBricks() {
  const data = await loadBricks();
  const lib = await loadLibrary().catch(() => null);
  const dialog = $('#brick-card');

  // every block of the home page's former platform diagram is here: Scavenger (a library) sits with the
  // knowledge, its search by robot role (a capability with no place in the workflow order) with the tools
  const rowOf = (x) => (x.kind === 'library' ? 'knowledge' : x.kind === 'capability' && x.order == null ? 'tool' : x.kind);
  for (const b of data.bricks.filter((x) => ['knowledge', 'tool', 'connection'].includes(rowOf(x)))) {
    const row = $(`#wall .row[data-kind="${rowOf(b)}"] .bricks`);
    const art = document.createElement('article');
    art.className = `brick ${b.status}`;
    art.id = `brick-${b.id}`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('aria-haspopup', 'dialog');
    const holder = document.createElement('div');
    const h = document.createElement('h4'); h.textContent = b.name;
    const chip = document.createElement('span');
    chip.className = `chip ${b.status}`; chip.textContent = b.status === 'live' ? 'Live' : 'On the workbench';
    btn.append(holder, h, chip);
    art.appendChild(btn);
    row.appendChild(art);
    track(art, microAnim(b, holder));
    btn.addEventListener('click', () => openCard(b));
  }

  // the open card's animation
  let last = performance.now(), cardRaf = 0;
  const tick = (now) => {
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;
    if (cardAnim) { cardAnim.t += dt; cardAnim.anim.update(cardAnim.t); cardRaf = requestAnimationFrame(tick); } else cardRaf = 0;
  };

  let cardAnim = null;
  function openCard(b) {
    $('#bc-title').textContent = b.name;
    $('#bc-status').innerHTML = `<span class="chip ${b.status}">${b.status === 'live' ? 'Live' : 'On the workbench'}</span>`;
    $('#bc-desc').textContent = b.description;
    const call = $('#bc-call');
    call.hidden = !b.agents_call_it_with;
    call.textContent = b.agents_call_it_with ? `Agents call it with… ${b.agents_call_it_with}` : '';
    const holder = $('#bc-anim'); holder.replaceChildren();
    cardAnim = { anim: microAnim(b, holder), t: 0 };
    if (!reduced && !cardRaf) { last = performance.now(); cardRaf = requestAnimationFrame(tick); }
    const extra = $('#bc-extra'); extra.replaceChildren();
    if (b.status === 'live' && b.id === 'mechanisms' && lib) {
      extra.innerHTML = `<div class="bc-nums"><div><b>${lib.counts.ready}</b>mechanisms</div><div><b>${lib.counts.families_with_mechanisms}</b>families</div><div><b>${lib.counts.compliant}</b>compliant</div></div>
        <div class="bc-strip">${lib.featured.map((m) => `<a href="${m.page}"><img src="/${m.plate}" alt="" loading="lazy">${m.name}</a>`).join('')}</div>`;
    }
    if (b.examples) { const p = document.createElement('p'); p.className = 'bc-ex'; p.textContent = `Examples: ${b.examples.join(', ')}.`; extra.appendChild(p); }
    if (b.links?.site) {
      const a = document.createElement('a'); a.className = 'link'; a.href = b.links.site; a.textContent = 'Open the library →';
      extra.appendChild(a);
    }
    dialog.showModal();
  }
  dialog.addEventListener('close', () => { cardAnim = null; });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
}

// ---------- the graph moment ----------
export function initGraph() {
  const fig = $('#graph'), s = $('#graph-svg');
  const nodes = [
    ['Motor', 'Actuators', 70, 150], ['Coupling', 'Standard parts', 235, 60], ['Transmission', 'Transmissions', 410, 150],
    ['Bearing', 'Standard parts', 575, 60], ['Housing', 'Structural elements', 740, 150], ['Manufacturing process', 'Manufacturing', 885, 60],
    ['Belt drive', 'Transmissions', 410, 280], ['Cyclic load', 'Fatigue', 740, 280],
  ];
  const edges = [[0, 1, 'compatible_with'], [1, 2, 'compatible_with', true], [2, 3, 'requires'], [3, 4, 'constrained_by'], [4, 5, 'constrained_by'], [6, 2, 'alternative_to'], [4, 7, 'fails_under']];
  defs(s);
  edges.forEach(([a, b, rel, warn], i) => {
    const A2 = nodes[a], B2 = nodes[b];
    const e = svg('line', { x1: A2[2], y1: A2[3], x2: B2[2], y2: B2[3], class: `g-edge${warn ? ' warn' : ''}`, 'stroke-dasharray': a >= 6 || b >= 6 ? '5 5' : null }, s);
    e.style.transitionDelay = `${0.4 + i * 0.18}s`;
    const mx = (A2[2] + B2[2]) / 2, my = (A2[3] + B2[3]) / 2;
    const l = svg('text', { x: mx, y: my + (a >= 6 || b >= 6 ? 4 : 4), class: 'g-lbl', 'text-anchor': 'middle', 'paint-order': 'stroke', stroke: '#ECEAE4', 'stroke-width': 5 }, s); l.textContent = rel;
    if (warn) { svg('line', { x1: mx, y1: my + 10, x2: 250, y2: 214, stroke: '#E0A100', 'stroke-dasharray': '2 3', class: 'g-lbl' }, s); const n = svg('text', { x: 250, y: 230, class: 'g-note', 'text-anchor': 'middle' }, s); n.textContent = 'compatible geometrically, but not at the required torque'; }
  });
  nodes.forEach(([name, libname, x, y], i) => {
    const g = svg('g', { class: 'g-node', transform: `translate(${x},${y})` }, s);
    const w = Math.max(name.length * 8.6, libname.length * 7) + 26;
    svg('rect', { x: -w / 2, y: -24, width: w, height: 48, rx: 10, style: i >= 6 ? 'stroke-dasharray:4 3' : '' }, g);
    const t1 = svg('text', { 'text-anchor': 'middle', y: -3 }, g); t1.textContent = name;
    const t2 = svg('text', { 'text-anchor': 'middle', y: 14, class: 'lib' }, g); t2.textContent = libname;
    g.style.transitionDelay = `${i * 0.08}s`;
  });
  once(fig, () => fig.classList.add('show'), 0.35);
  if (reduced) fig.classList.add('show');
}
