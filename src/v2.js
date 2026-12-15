// Sections added in PRD v2: market, composition, co-design, platform, capabilities (with the stairs
// walkthrough), the real brick and the parameter slider.
// Everything illustrative is labelled as such in the page; everything else comes from library output.
import { $, $$, svg, clamp, lerp, ease, reduced, once, onVisible, loop, typeText, sleep } from './util.js';
import { microAnim, track, loadBricks } from './bricks.js';

const C = { ink: '#1F2023', muted: '#5E6063', bar: '#C4C4C1', inset: '#6F7378', gold: '#D4A72C', rim: '#1A1A1A', trace: '#F39A33', red: '#D2452B', green: '#2E9E5B', amber: '#E0A100', paper: '#F7F5F0' };
const T = (el, x, y, s = 1, r = 0) => el.setAttribute('transform', `translate(${x},${y}) rotate(${r}) scale(${s})`);
const text = (p, x, y, str, attrs = {}) => { const e = svg('text', { x, y, ...attrs }, p); e.textContent = str; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ============ market: the robot-building stack fills in ============
export function initMarket() {
  const fig = $('#stack'), lines = $('#stack-lines');
  const draw = () => {
    const box = fig.getBoundingClientRect(), jy = $('.layer.mech .jy', fig).getBoundingClientRect();
    lines.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    lines.replaceChildren();
    // route along the right edge of the stack so the lines never cross the names
    const from = [jy.right - box.left + 4, jy.top + jy.height / 2 - box.top];
    const edge = $('.layer.mech', fig).getBoundingClientRect().right - box.left - 18;
    for (const l of ['1', '4']) {
      const h = $(`.layer[data-l="${l}"] h3`, fig).getBoundingClientRect();
      const to = [h.right - box.left + 14, h.top + h.height / 2 - box.top];
      const x = edge - (l === '1' ? 22 : 0);
      svg('path', { d: `M${from[0]},${from[1]} H${x - 12} Q${x},${from[1]} ${x},${from[1] - 12} V${to[1] + 12} Q${x},${to[1]} ${x - 12},${to[1]} H${to[0]}`, class: 'sl', pathLength: 1 }, lines);
      svg('circle', { cx: to[0], cy: to[1], r: 4, class: 'sl-dot' }, lines);
    }
  };
  draw();
  new ResizeObserver(draw).observe(fig);
  if (reduced) { fig.classList.add('show', 'done'); return; }
  once(fig, () => { fig.classList.add('show'); setTimeout(() => { draw(); fig.classList.add('done'); }, 3600); }, 0.25);
}

// ============ composition: components don't add up by themselves ============
export function initComposition() {
  const scroller = $('#comp-scroll'), lis = $$('#comp-lines li');
  const sw = $('#comp-sw'), mech = $('#comp-mech');

  // --- software: two code blocks snap through one socket and turn green
  const block = (x, tab) => {
    const g = svg('g', {}, sw);
    const d = tab
      ? 'M0,0 H110 V30 H124 V54 H110 V84 H0 Z'
      : 'M0,0 H110 V84 H0 V54 H14 V30 H0 Z';
    const body = svg('path', { d, fill: '#fff', stroke: C.ink, 'stroke-width': 2, 'stroke-linejoin': 'round' }, g);
    [16, 30, 44, 58].forEach((y, i) => svg('rect', { x: tab ? 12 : 26, y, width: [70, 50, 62, 40][i], height: 6, rx: 3, fill: i === 1 ? C.trace : C.inset, opacity: 0.8 }, g));
    T(g, x, 92);
    return { g, body };
  };
  const A = block(10, true), B = block(176, false);
  const ok = text(sw, 150, 230, '✓ done, in one click', { 'text-anchor': 'middle', class: 'comp-ok' });
  const iface = text(sw, 150, 70, 'one logical interface', { 'text-anchor': 'middle', class: 'comp-lbl' });

  // --- mechanical: motor and gearbox, six channels between them, then the graph
  const pair = svg('g', {}, mech), graph = svg('g', { opacity: 0 }, mech);
  const motor = svg('g', {}, pair);
  svg('rect', { x: 0, y: 0, width: 118, height: 110, rx: 12, fill: '#2C3038' }, motor);
  [18, 40, 62, 84].forEach((y) => svg('rect', { x: 10, y, width: 98, height: 6, rx: 3, fill: '#3A3F48' }, motor));
  svg('rect', { x: 118, y: 47, width: 34, height: 16, rx: 3, fill: C.inset }, motor);
  text(motor, 59, 132, 'motor', { 'text-anchor': 'middle', class: 'comp-lbl' });
  const gbox = svg('g', {}, pair);
  svg('rect', { x: 0, y: -6, width: 130, height: 122, rx: 12, fill: C.bar, stroke: C.inset, 'stroke-width': 2 }, gbox);
  svg('rect', { x: -2, y: 46, width: 16, height: 18, rx: 2, fill: '#3B3E43' }, gbox);
  const gA = svg('circle', { cx: 50, cy: 55, r: 22, fill: C.gold, stroke: C.rim, 'stroke-width': 2, 'stroke-dasharray': '4 3' }, gbox);
  const gB = svg('circle', { cx: 92, cy: 40, r: 14, fill: '#E9E6DE', stroke: C.rim, 'stroke-width': 2, 'stroke-dasharray': '3 3' }, gbox);
  text(gbox, 65, 138, 'gearbox', { 'text-anchor': 'middle', class: 'comp-lbl' });
  const CH = [['geometry', 'shaft fits the bore'], ['forces', 'torque'], ['motion', 'rotation'], ['energy', 'heat'], ['material', 'stress'], ['manufacturing', 'tolerance gap']];
  const chans = CH.map(([name, sub], i) => {
    const g = svg('g', { opacity: 0.12 }, pair);
    const r = svg('rect', { x: 0, y: 0, width: 196, height: 30, rx: 15, fill: '#fff', stroke: C.ink, 'stroke-width': 1.3 }, g);
    const icon = svg('g', { transform: 'translate(18,15)' }, g);
    const ic = [
      () => { svg('circle', { r: 7, fill: 'none', stroke: C.ink, 'stroke-width': 1.6 }, icon); svg('circle', { r: 3.5, fill: C.ink }, icon); },
      () => svg('path', { d: 'M-7,3 A7,7 0 1 1 3,7 M3,7 l-1,-5 M3,7 l-5,0', fill: 'none', stroke: C.ink, 'stroke-width': 1.6 }, icon),
      () => svg('path', { d: 'M-8,0 A8,8 0 0 1 8,0 M-4,4 A4,4 0 0 0 4,4', fill: 'none', stroke: C.ink, 'stroke-width': 1.6 }, icon),
      () => svg('path', { d: 'M-6,7 q3,-4 0,-7 q-3,-4 0,-7 M0,7 q3,-4 0,-7 q-3,-4 0,-7 M6,7 q3,-4 0,-7 q-3,-4 0,-7', fill: 'none', stroke: C.ink, 'stroke-width': 1.4 }, icon),
      () => { const gr = svg('rect', { x: -8, y: -6, width: 16, height: 12, rx: 2, fill: 'url(#cm-stress)' }, icon); return gr; },
      () => svg('path', { d: 'M-8,-6 V6 M8,-6 V6 M-5,0 H5 M-5,0 l3,-3 M-5,0 l3,3 M5,0 l-3,-3 M5,0 l-3,3', fill: 'none', stroke: C.ink, 'stroke-width': 1.4 }, icon),
    ];
    ic[i]();
    text(g, 34, 14, name, { class: 'ch-name' });
    text(g, 34, 25, sub, { class: 'ch-sub' });
    const mark = text(g, 180, 20, '', { 'text-anchor': 'middle', class: 'ch-mark' });
    T(g, 222, 14 + i * 40);
    return { g, r, mark };
  });
  const verdict = text(pair, 320, 292, '', { 'text-anchor': 'middle', class: 'comp-verdict' });
  const defs = svg('defs', {}, mech);
  const lg = svg('linearGradient', { id: 'cm-stress' }, defs);
  [['0', '#3A6FD8'], ['.5', '#E0C341'], ['1', '#D2452B']].forEach(([o, c]) => svg('stop', { offset: o, 'stop-color': c }, lg));
  const glow = svg('filter', { id: 'cm-glow', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs);
  svg('feGaussianBlur', { stdDeviation: 3 }, glow);

  // the graph the pair becomes one edge of
  const GN = [[90, 70], [210, 40], [330, 80], [450, 50], [560, 100], [120, 190], [250, 160], [370, 200], [500, 210], [590, 250], [200, 260], [60, 250]];
  const GE = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 2], [6, 7], [7, 8], [8, 4], [8, 9], [7, 10], [10, 11], [5, 11], [1, 6], [3, 8]];
  const gEdges = GE.map(([a, b]) => ({
    glow: svg('line', { x1: GN[a][0], y1: GN[a][1], x2: GN[b][0], y2: GN[b][1], stroke: C.trace, 'stroke-width': 8, opacity: 0.35, filter: 'url(#cm-glow)' }, graph),
    line: svg('line', { x1: GN[a][0], y1: GN[a][1], x2: GN[b][0], y2: GN[b][1], stroke: C.trace, 'stroke-width': 3, 'stroke-linecap': 'round' }, graph),
  }));
  GN.forEach(([x, y]) => svg('circle', { cx: x, cy: y, r: 9, fill: '#E9E6DE', stroke: C.muted, 'stroke-width': 1.5 }, graph));
  // the pair's edge, labelled
  const pairEdge = 6; // edge 6–2
  text(graph, (GN[6][0] + GN[2][0]) / 2 + 30, (GN[6][1] + GN[2][1]) / 2 + 4, 'motor ↔ gearbox', { class: 'comp-lbl' });
  const edgesCap = text(graph, 320, 292, 'The edges are the product.', { 'text-anchor': 'middle', class: 'comp-verdict big' });

  let step = -1, since = 0;
  const setStep = (s) => {
    if (s === step) return;
    step = s; since = 0;
    lis.forEach((li, i) => { li.classList.toggle('on', i === s); li.classList.toggle('past', i < s); });
  };
  function frame(t, dt = 0) {
    since += dt;
    const s = step;
    // software settles during sentence 1 and stays done
    const k = s >= 0 ? ease(clamp(since / 1.1 + (s > 0 ? 1 : 0))) : 0;
    T(A.g, lerp(10, 54, k), 92); T(B.g, lerp(176, 164, k), 92);
    const snapped = k >= 1;
    [A, B].forEach((b) => { b.body.setAttribute('fill', snapped ? '#DDF2E4' : '#fff'); b.body.setAttribute('stroke', snapped ? C.green : C.ink); });
    ok.setAttribute('opacity', snapped ? 1 : 0); iface.setAttribute('opacity', 0.4 + 0.6 * k);
    // mechanical pair approaches during sentence 2
    const m = s >= 1 ? ease(clamp(since / 0.9 + (s > 1 ? 1 : 0))) : 0;
    T(motor, lerp(10, 40, m), 95); T(gbox, lerp(500, 470, m), 95);
    gA.setAttribute('transform', `rotate(${t * 60} 50 55)`); gB.setAttribute('transform', `rotate(${-t * 95} 92 40)`);
    chans.forEach((c, i) => {
      const on = s >= 1 ? clamp((since - 0.6 - i * 0.25) / 0.3 + (s > 1 ? 9 : 0)) : 0;
      c.g.setAttribute('opacity', 0.12 + 0.88 * on);
      let fill = '#fff', stroke = C.ink, mk = '';
      if (s >= 2) {
        if (i === 0) { fill = '#DDF2E4'; stroke = C.green; mk = '✓'; }
        else if (i === 1) { const fl = s > 2 || Math.sin(t * 9) > -0.2; fill = fl ? '#F8D3CA' : '#fff'; stroke = C.red; mk = '✗'; }
        else c.g.setAttribute('opacity', 0.45);
      }
      c.r.setAttribute('fill', fill); c.r.setAttribute('stroke', stroke); c.mark.textContent = mk;
      c.mark.setAttribute('fill', i === 0 ? C.green : C.red);
    });
    verdict.textContent = s >= 2 ? 'valid alone, unsuitable together: not at the required torque' : '';
    // sentence 4: zoom out, the pair becomes one edge, the edges glow
    const z = s >= 3 ? ease(clamp(since / 1.4)) : 0;
    const e6 = [(GN[6][0] + GN[2][0]) / 2, (GN[6][1] + GN[2][1]) / 2];
    pair.setAttribute('transform', `translate(${lerp(0, e6[0] - 320 * 0.18, z)},${lerp(0, e6[1] - 150 * 0.18, z)}) scale(${lerp(1, 0.18, z)})`);
    pair.setAttribute('opacity', 1 - clamp((z - 0.6) / 0.4));
    graph.setAttribute('opacity', clamp((z - 0.35) / 0.4));
    gEdges.forEach((e, i) => {
      const d = clamp((since - 1.2 - i * 0.08) / 0.4);
      const pulse = 0.25 + 0.2 * Math.sin(t * 3 + i);
      e.line.setAttribute('opacity', i === pairEdge ? 1 : d);
      e.glow.setAttribute('opacity', (i === pairEdge ? 0.6 : pulse) * d);
    });
    edgesCap.setAttribute('opacity', clamp((since - 2.2) / 0.5));
  }

  if (reduced) {
    $('#composition').classList.add('static');
    lis.forEach((li) => li.classList.add('on'));
    step = 2; since = 99; frame(0);
    return;
  }
  const progress = () => {
    const r = scroller.getBoundingClientRect(), span = r.height - innerHeight;
    return clamp(-r.top / Math.max(1, span));
  };
  let last = 0;
  loop(scroller, (t) => {
    const dt = t - last; last = t;
    setStep(Math.min(3, Math.floor(progress() * 4.2)));
    frame(t, Math.max(0, dt));
  });
  setStep(0);
}

// ============ co-design: the motor ripple ============
export function initCodesign() {
  const s = $('#ripple-svg'), fig = $('#ripple');
  const defs = svg('defs', {}, s);
  const mk = svg('marker', { id: 'rp-ar', viewBox: '0 0 8 8', refX: 6, refY: 4, markerWidth: 7, markerHeight: 7, orient: 'auto' }, defs);
  svg('path', { d: 'M0 0 L8 4 L0 8 z', fill: C.trace }, mk);
  // leg (same visual language as the showcase: grey bars, gold bearings, dark motor)
  svg('line', { x1: 40, x2: 320, y1: 400, y2: 400, stroke: C.ink, 'stroke-width': 2 }, s);
  svg('rect', { x: 60, y: 82, width: 250, height: 34, rx: 17, fill: C.bar, stroke: C.inset, 'stroke-width': 2 }, s);
  const legG = svg('g', {}, s);
  const thigh = svg('rect', { x: -9, y: 0, width: 18, height: 120, rx: 9, fill: C.bar, stroke: C.inset, 'stroke-width': 2 }, legG);
  const shinG = svg('g', {}, legG);
  svg('rect', { x: -7, y: 0, width: 14, height: 126, rx: 7, fill: C.bar, stroke: C.inset, 'stroke-width': 2 }, shinG);
  svg('ellipse', { cx: 0, cy: 128, rx: 14, ry: 7, fill: '#2C3038' }, shinG);
  const knee = svg('g', {}, legG); svg('circle', { r: 11, fill: C.rim }, knee); svg('circle', { r: 6.5, fill: C.gold }, knee);
  const motorG = svg('g', {}, s);
  const motorC = svg('circle', { r: 26, fill: '#2C3038', stroke: C.gold, 'stroke-width': 4 }, motorG);
  const rotor = svg('line', { x1: 0, y1: 0, x2: 0, y2: -18, stroke: C.trace, 'stroke-width': 4, 'stroke-linecap': 'round' }, motorG);
  text(s, 185, 470, 'hip motor', { 'text-anchor': 'middle', class: 'rp-lbl' });
  // torque requirement bar
  svg('rect', { x: 330, y: 150, width: 26, height: 230, rx: 6, fill: 'none', stroke: C.muted, 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }, s);
  const tq = svg('rect', { x: 333, width: 20, rx: 4, fill: C.trace }, s);
  text(s, 343, 400, 'torque', { 'text-anchor': 'middle', class: 'rp-lbl' });
  text(s, 343, 414, 'requirement', { 'text-anchor': 'middle', class: 'rp-lbl' });
  // the loop of consequences
  const O = [640, 222], R = 160;
  const NODES = ['leg mass', 'inertia', 'loads on proximal joints', 'structural & actuator requirements', 'energy use', 'battery size', 'total mass'];
  const ang = (i) => Math.PI + ((i + 1) / (NODES.length + 1)) * Math.PI * 2;
  const P = (a, r = R) => [O[0] + r * Math.cos(a), O[1] + r * Math.sin(a)];
  svg('circle', { cx: O[0], cy: O[1], r: R, fill: 'none', stroke: '#C9C6BE', 'stroke-width': 2, 'stroke-dasharray': '5 6' }, s);
  const arc = svg('path', { fill: 'none', stroke: C.trace, 'stroke-width': 4, 'stroke-linecap': 'round', 'marker-end': 'url(#rp-ar)' }, s);
  const back = svg('path', { fill: 'none', stroke: C.trace, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-dasharray': '2 8', opacity: 0 }, s);
  const src = P(Math.PI);
  const srcG = svg('g', {}, s);
  svg('rect', { x: -66, y: -20, width: 132, height: 40, rx: 20, fill: '#2C3038' }, srcG);
  text(srcG, 0, 5, 'larger motor', { 'text-anchor': 'middle', class: 'rp-node-dark' });
  T(srcG, src[0], src[1]);
  // dashed link from the hip motor to the loop's source node
  svg('path', { d: `M210,99 C330,40 ${src[0] - 60},${src[1] - 120} ${src[0] - 20},${src[1] - 22}`, fill: 'none', stroke: C.muted, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, s);
  const nodes = NODES.map((name, i) => {
    const p = P(ang(i)), g = svg('g', {}, s);
    const ring = svg('circle', { r: 0, fill: 'none', stroke: C.trace, 'stroke-width': 2 }, g);
    const w = Math.max(96, name.length * 6.9 + 34);
    const box = svg('rect', { x: -w / 2, y: -17, width: w, height: 34, rx: 17, fill: '#fff', stroke: C.ink, 'stroke-width': 1.5 }, g);
    text(g, -8, 5, name, { 'text-anchor': 'middle', class: 'rp-node' });
    const up = text(g, w / 2 - 14, 6, '', { 'text-anchor': 'middle', class: 'rp-up' });
    const meter = svg('rect', { x: -w / 2 + 10, y: 21, height: 4, rx: 2, fill: C.trace }, g);
    T(g, p[0], p[1]);
    return { g, ring, box, up, meter, w };
  });
  const feed = text(s, O[0], 452, '…which feeds back into the original torque requirement.', { 'text-anchor': 'middle', class: 'rp-feed' });
  const settled = text(s, O[0], O[1] + 6, '', { 'text-anchor': 'middle', class: 'rp-settled' });
  const lapTxt = text(s, O[0], O[1] - 14, '', { 'text-anchor': 'middle', class: 'rp-lap' });

  const arcPath = (u) => {
    if (u <= 0) return '';
    const a0 = Math.PI, a1 = Math.PI + u * Math.PI * 2 * (NODES.length / (NODES.length + 1));
    const p0 = P(a0, R), p1 = P(a1, R), large = a1 - a0 > Math.PI ? 1 : 0;
    return `M${p0[0]},${p0[1]} A${R},${R} 0 ${large} 1 ${p1[0]},${p1[1]}`;
  };
  const lastP = P(ang(NODES.length - 1));
  back.setAttribute('d', `M${lastP[0]},${lastP[1]} A${R},${R} 0 0 1 ${src[0]},${src[1] - 20}`);

  let mode = 'seq', t0 = 0;
  const STEP = 0.55, LAP = NODES.length * STEP + 2.2;
  function pose(t) {
    const sw = Math.sin(t * 2.2) * 0.28;
    const hip = [185, 99], kneeP = [hip[0] + 120 * Math.sin(sw), hip[1] + 120 * Math.cos(sw)];
    legG.setAttribute('transform', '');
    thigh.setAttribute('transform', `translate(${hip[0]},${hip[1]}) rotate(${-sw * 57.3})`);
    T(knee, kneeP[0], kneeP[1]);
    shinG.setAttribute('transform', `translate(${kneeP[0]},${kneeP[1]}) rotate(${(-sw * 0.4 + 0.25 + Math.max(0, Math.sin(t * 2.2 + 1)) * 0.3) * 57.3})`);
    T(motorG, hip[0], hip[1]); rotor.setAttribute('transform', `rotate(${t * 240})`);
  }
  function frame(t) {
    pose(t);
    const local = t - t0;
    if (mode === 'seq') {
      const lap = Math.min(2, Math.floor(local / LAP)), u = local - lap * LAP;
      const sev = lap + 1, k = Math.floor(u / STEP);
      motorC.setAttribute('r', 26 + 6 * sev * clamp(u / 0.4) + 6 * lap);
      arc.setAttribute('d', arcPath(clamp(u / (NODES.length * STEP))));
      nodes.forEach((n, i) => {
        const on = k > i || u > NODES.length * STEP;
        const since = u - i * STEP;
        n.box.setAttribute('fill', on ? '#FDE6CF' : '#fff');
        n.up.textContent = on ? '↑'.repeat(sev) : '';
        n.ring.setAttribute('r', since > 0 && since < 0.8 ? 18 + since * 60 : 0);
        n.ring.setAttribute('opacity', since > 0 ? 1 - since / 0.8 : 0);
        n.meter.setAttribute('width', on ? Math.min(n.w - 20, 18 * sev + 6) : 0);
      });
      const closing = clamp((u - NODES.length * STEP) / 0.6);
      back.setAttribute('opacity', closing);
      feed.setAttribute('opacity', closing);
      const h = 50 + 45 * lap + 45 * closing;
      tq.setAttribute('y', 377 - h); tq.setAttribute('height', h);
      lapTxt.textContent = `lap ${lap + 1}`; settled.textContent = lap === 2 && closing >= 1 ? 'and again…' : '';
      if (local > LAP * 3 + 1.2) t0 = t;
    } else {
      // co-designed: every node adjusts at once, the loop settles
      const damp = Math.exp(-local * 0.9), wob = Math.sin(local * 5) * damp;
      motorC.setAttribute('r', 30 + 6 * wob);
      arc.setAttribute('d', arcPath(1));
      back.setAttribute('opacity', 0.35);
      feed.setAttribute('opacity', 0);
      nodes.forEach((n, i) => {
        n.box.setAttribute('fill', damp > 0.05 ? '#FDE6CF' : '#E3F3E8');
        n.box.setAttribute('stroke', damp > 0.05 ? C.ink : C.green);
        n.up.textContent = '';
        n.ring.setAttribute('r', local < 0.8 ? 18 + local * 60 : 0); n.ring.setAttribute('opacity', 1 - local / 0.8);
        n.meter.setAttribute('width', Math.max(4, 30 + 14 * Math.sin(local * 5 + i) * damp));
      });
      const h = 95 + 30 * wob;
      tq.setAttribute('y', 377 - h); tq.setAttribute('height', h);
      lapTxt.textContent = ''; settled.textContent = damp < 0.05 ? 'settled together ✓' : 'resolving together…';
      if (local > 8) t0 = t;
    }
  }
  const setMode = (m) => {
    mode = m; t0 = now;
    $$('.ripple-ctl [data-mode]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mode === m)));
    nodes.forEach((n) => n.box.setAttribute('stroke', C.ink));
    if (reduced) frame(m === 'seq' ? LAP - 0.2 : 9);
  };
  let now = 0;
  $$('.ripple-ctl [data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
  $('#ripple-go').addEventListener('click', () => { t0 = now; if (reduced) frame(mode === 'seq' ? LAP - 0.2 : 9); });
  if (reduced) { frame(LAP - 0.2); return; }
  loop(fig, (t) => { now = t; frame(t); });
}

// ============ platform: tiers drop in; every block explains itself ============
const APPS = {
  agent: { name: 'Your AI agent', text: 'Any agent can call the libraries and tools directly, over MCP, the CLI, Python or static JSON, without adopting a Junkyard application.', link: ['#agents', 'See how agents call it'] },
  workflows: { name: 'Robotics design workflows', text: 'Design tools and pipelines can use the same knowledge and computation as one step among their own.' },
  platforms: { name: 'Hardware design platforms', text: 'Platforms that already generate CAD or electronics can add a mechanical engineering check behind what they generate.' },
  dog: { name: 'Our test project: the robot dog', text: 'One application of the platform, built by us to test it. Every limitation it hits identifies a missing engineering capability.', link: ['#dog', 'See the test project'] },
};
const APP_ICON = '<svg class="ba" viewBox="0 0 160 96"><g fill="none" stroke="#1F2023" stroke-width="1.5"><rect x="12" y="10" width="136" height="16" rx="5"/><rect x="12" y="36" width="40" height="22" rx="5"/><rect x="60" y="36" width="40" height="22" rx="5"/><rect x="108" y="36" width="40" height="22" rx="5"/><rect x="12" y="70" width="136" height="16" rx="5" stroke="#F39A33" stroke-width="2.5"/></g></svg>';

export async function initPlatform() {
  const wrap = $('#platform-fig'), fig = $('.platform', wrap);
  const data = await loadBricks();
  const byId = Object.fromEntries(data.bricks.map((b) => [b.id, b]));
  const chips = $$('[data-brick], [data-app]', fig);
  const anim = $('#pf-anim');
  let current = null, auto = !reduced, k = 0, since = 0;
  function select(el, user) {
    if (user) auto = false;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === el)));
    const p = el.closest('.pillar')?.dataset.p;
    // light the path through the brick's pillar, or through all three for an application
    $$('.pillar, .drops i', fig).forEach((x) => x.classList.toggle('lit', !p || x.dataset.p === p));
    anim.replaceChildren();
    current = null;
    const link = $('#pf-link'), call = $('#pf-call');
    link.hidden = true; call.hidden = true;
    if (el.dataset.brick) {
      const b = byId[el.dataset.brick];
      $('#pf-where').textContent = p;
      $('#pf-title').textContent = b.name;
      $('#pf-status').innerHTML = b.status === 'live' ? '<span class="chip live">Live</span>' : '<span class="chip workbench">On the workbench</span>';
      $('#pf-text').textContent = b.description + (b.examples ? ` Examples: ${b.examples.join(', ')}.` : '');
      if (b.agents_call_it_with) { call.hidden = false; call.textContent = `Agents call it with… ${b.agents_call_it_with}`; }
      if (b.links?.site) { link.hidden = false; link.href = b.links.site; link.textContent = 'Open the library →'; }
      current = { anim: microAnim(b, anim), t: 0 };
    } else {
      const a = APPS[el.dataset.app];
      $('#pf-where').textContent = 'application';
      $('#pf-title').textContent = a.name;
      $('#pf-status').innerHTML = el.dataset.app === 'dog' ? '<span class="chip progress">In progress</span>' : '';
      $('#pf-text').textContent = a.text;
      if (a.link) { link.hidden = false; link.href = a.link[0]; link.textContent = `${a.link[1]} →`; }
      anim.innerHTML = APP_ICON;
    }
  }
  // phones: each pillar shows its live blocks; the planned ones open with "Show planned (n)"
  for (const pillar of $$('.pillar', fig)) {
    const n = $$('.pchip:not(.live)', pillar).length;
    if (!n) continue;
    const more = document.createElement('button');
    more.type = 'button'; more.className = 'pf-more'; more.setAttribute('aria-expanded', 'false');
    const label = (open) => (more.textContent = open ? 'Hide planned' : `Show planned (${n})`);
    label(false);
    more.addEventListener('click', () => { const open = !pillar.classList.contains('open'); pillar.classList.toggle('open', open); more.setAttribute('aria-expanded', String(open)); label(open); });
    pillar.appendChild(more);
  }
  chips.forEach((c) => {
    c.addEventListener('click', () => select(c, true));
    c.addEventListener('mouseenter', () => select(c, true));
    c.addEventListener('focus', () => select(c, true));
  });
  select(chips[0]);
  if (reduced) { fig.classList.add('show'); return; }
  once(fig, () => fig.classList.add('show'), 0.25);
  // cycle through the blocks until someone interacts
  let last = 0;
  loop(wrap, (t) => {
    const dt = Math.min(0.1, t - last); last = t;
    if (current) { current.t += dt; current.anim.update(current.t); }
    since += dt;
    if (auto && since > 3.2) {
      since = 0;
      // skip blocks that are folded away on phones
      for (let n = 0; n < chips.length; n++) { k = (k + 1) % chips.length; if (chips[k].offsetParent) break; }
      select(chips[k]);
    }
  });
}

// ============ capabilities: the map and the stairs walkthrough ============
const STEPS = [
  {
    title: '1. Turn the request into requirements', caps: ['functional-decomposition'], call: 'decompose(requirements=request)',
    text: 'The agent asks instead of guessing: “The agent must not silently assume a payload, load factor, material allowable or duty cycle.”',
  },
  {
    title: '2. Find candidate architectures', caps: ['architecture-synthesis', 'component-selection'], call: 'synthesize_architectures(requirements)\nsearch_mechanisms(query="climb a step while carrying a load")',
    text: 'Four candidates to compare, not recommendations.',
  },
  {
    title: '3. Compare them', caps: ['engineering-calculations', 'system-co-design'], call: 'compare(candidates, criteria)  # qualitative only',
    text: 'Co-design at work: legs add actuators, actuators add mass, and mass eats the 3 kg budget. Marks are illustrative, not an assessment, and no winner is declared.',
  },
  {
    title: '4. Check what fits together', caps: ['compatibility'], call: 'check_compatibility(assembly)',
    text: 'One candidate, checked in turn. One edge needs a closer look: the torque at the step edge.',
  },
  {
    title: '5. Generate and simulate', caps: ['parametric-cad', 'simulation'], call: 'generate_cad(assembly)\nsimulate(model, load_case="step edge")',
    text: 'A rough model climbs a step in simulation; the frame shows where the stress concentrates.',
  },
  {
    title: '6. Diagnose and revise', caps: ['diagnostics', 'optimization'], call: 'diagnose(results)\nrevise(model, action)  →  simulate(...)',
    text: 'The part is thickened, the analysis is rerun, and the loop closes. It goes round again until the requirements are met.',
  },
];

export async function initCapabilities() {
  const data = await loadBricks();
  const caps = data.bricks.filter((b) => b.kind === 'capability' && b.order != null).sort((a, b) => a.order - b.order);
  const byId = Object.fromEntries(caps.map((c) => [c.id, c]));
  const grid = $('#cap-grid'), mini = $('#walk-mini');
  const chip = (c) => (c.status === 'live' ? `<span class="chip live">Live${c.live_scope ? ` · ${esc(c.live_scope)}` : ''}</span>` : '<span class="chip workbench">On the workbench</span>');
  for (const c of caps) {
    const li = document.createElement('li');
    li.className = `cap ${c.status}`; li.id = `cap-${c.id}`;
    const holder = document.createElement('div');
    li.appendChild(holder);
    li.insertAdjacentHTML('beforeend', `<h3>${esc(c.name)}</h3><p>${esc(c.description)}.</p>${chip(c)}`);
    grid.appendChild(li);
    track(li, microAnim(c, holder));
    const m = document.createElement('li');
    m.className = `mcap ${c.status}`; m.dataset.id = c.id; m.innerHTML = `<i>${c.order}</i><span>${esc(c.name)}</span>`;
    mini.appendChild(m);
  }
  // filter: defaults to the full platform, with live tiles highlighted
  $$('.cap-filter [data-f]').forEach((b) => b.addEventListener('click', () => {
    $$('.cap-filter [data-f]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    grid.classList.toggle('only-live', b.dataset.f === 'live');
  }));

  // ---- walkthrough ----
  const stepsEl = $('#walk-steps'), ws = $('#walk-svg');
  STEPS.forEach((st, i) => {
    const li = document.createElement('li');
    li.setAttribute('role', 'presentation');
    li.innerHTML = `<button type="button" role="tab" aria-selected="false" id="wstep-${i}">${i + 1}<span>${esc(st.title.replace(/^\d+\. /, ''))}</span></button>`;
    stepsEl.appendChild(li);
    li.firstChild.addEventListener('click', () => { playing = false; syncPlay(); go(i); });
  });
  let cur = -1, since = 0, playing = !reduced, drawFn = null;
  const syncPlay = () => { const b = $('#walk-play'); b.textContent = playing ? 'Pause' : 'Play'; b.setAttribute('aria-pressed', String(playing)); };
  function go(i) {
    cur = (i + STEPS.length) % STEPS.length; since = 0;
    const st = STEPS[cur];
    $$('#walk-steps button').forEach((b, k) => { b.setAttribute('aria-selected', String(k === cur)); b.classList.toggle('done', k < cur); });
    $('#walk-title').textContent = st.title;
    $('#walk-chips').innerHTML = st.caps.map((id) => `<span class="cap-tag">${esc(byId[id].name)}</span>${chip(byId[id])}`).join(' ');
    $('#walk-call').textContent = st.call;
    $('#walk-text').textContent = st.text;
    $$('#walk-mini li').forEach((m) => m.classList.toggle('on', st.caps.includes(m.dataset.id)));
    $$('#cap-grid .cap').forEach((m) => m.classList.toggle('lit', st.caps.includes(m.id.slice(4))));
    ws.replaceChildren();
    drawFn = WALK[cur](ws);
    drawFn(reduced ? 99 : 0);
  }
  $('#walk-prev').addEventListener('click', () => { playing = false; syncPlay(); go(cur - 1); });
  $('#walk-next').addEventListener('click', () => { playing = false; syncPlay(); go(cur + 1); });
  $('#walk-play').addEventListener('click', () => { playing = !playing; syncPlay(); });
  syncPlay();
  go(0);
  const prompt = $('#walk-prompt');
  if (reduced) { prompt.textContent = prompt.dataset.text; prompt.classList.add('done'); $('#walk-play').hidden = true; return; }
  let started = false;
  once($('#walk'), async () => { await typeText(prompt, prompt.dataset.text, 40); started = true; since = 0; }, 0.3);
  let last = 0;
  loop($('#walk'), (t) => {
    const dt = t - last; last = t;
    if (!started) return;
    since += dt;
    drawFn?.(since);
    if (playing && since > 7.5) go(cur + 1);
  });
}

// the six walkthrough visuals; each returns draw(t) where t is seconds since the step opened
const WALK = [
  // 1 · the sentence splits into tagged chips; missing inputs appear as amber "?"
  (s) => {
    text(s, 20, 34, 'I need a 3 kg robot capable of climbing irregular stairs while carrying', { class: 'w-src' });
    text(s, 20, 56, 'a 500 g payload. Compare suitable mechanical architectures before designing it.', { class: 'w-src' });
    const chips = [['mass ≤ 3 kg', 0], ['payload 500 g', 0], ['terrain: irregular stairs', 0], ['task: climb', 0], ['step height?', 1], ['material?', 1], ['battery life?', 1]];
    const els = chips.map(([l, q], i) => {
      const g = svg('g', {}, s), w = l.length * 9 + 28;
      svg('rect', { width: w, height: 36, rx: 18, fill: q ? '#FBE3A6' : '#fff', stroke: q ? '#9A6B00' : C.ink, 'stroke-width': 1.5, 'stroke-dasharray': q ? '5 4' : null }, g);
      text(g, w / 2, 23, l, { 'text-anchor': 'middle', class: q ? 'w-q' : 'w-chip' });
      const row = q ? 1 : 0, col = q ? i - 4 : i;
      const x = q ? 20 + col * 190 : [20, 170, 335, 600][col], y = row ? 230 : 120;
      return { g, x, y };
    });
    text(s, 20, 210, 'Missing inputs: the agent asks instead of guessing', { class: 'w-lbl' });
    return (t) => els.forEach((e, i) => { const k = ease(clamp((t - 0.4 - i * 0.3) / 0.5)); e.g.setAttribute('transform', `translate(${lerp(300, e.x, k)},${lerp(40, e.y, k)})`); e.g.setAttribute('opacity', k); });
  },
  // 2 · four candidate architectures, each climbing a step
  (s) => {
    const names = ['tracked', 'legged (quadruped)', 'wheel-leg (whegs)', 'rocker-bogie wheels'];
    const cards = names.map((n, i) => {
      const g = svg('g', {}, s);
      svg('rect', { width: 172, height: 250, rx: 14, fill: '#fff', stroke: C.ink, 'stroke-width': 1.4 }, g);
      text(g, 86, 30, n, { 'text-anchor': 'middle', class: 'w-chip' });
      text(g, 86, 236, 'candidate', { 'text-anchor': 'middle', class: 'w-lbl' });
      svg('path', { d: 'M10,190 H90 V160 H162', fill: 'none', stroke: C.ink, 'stroke-width': 2 }, g);
      const bot = svg('g', {}, g);
      return { g, bot, i, x: 14 + i * 188 };
    });
    const groundY = (x) => (x < 82 ? 190 : x > 98 ? 160 : 190 - ((x - 82) / 16) * 30);
    const parts = cards.map((c) => {
      const b = c.bot, P = {};
      if (c.i === 0) { P.track = svg('rect', { x: -26, y: -16, width: 52, height: 16, rx: 8, fill: '#2C3038' }, b); P.body = svg('rect', { x: -18, y: -30, width: 36, height: 14, rx: 3, fill: C.bar, stroke: C.inset }, b); P.w = [-18, 0, 18].map((x) => svg('circle', { cx: x, cy: -8, r: 4, fill: C.gold }, b)); }
      if (c.i === 1) { P.body = svg('rect', { x: -24, y: -44, width: 48, height: 14, rx: 6, fill: C.bar, stroke: C.inset }, b); P.legs = [-18, -8, 10, 20].map(() => svg('path', { fill: 'none', stroke: C.ink, 'stroke-width': 3, 'stroke-linecap': 'round' }, b)); }
      if (c.i === 2) { P.body = svg('rect', { x: -22, y: -32, width: 44, height: 12, rx: 4, fill: C.bar, stroke: C.inset }, b); P.wh = [-16, 16].map((x) => { const g = svg('g', {}, b); [0, 1, 2].forEach((k) => svg('line', { x1: 0, y1: 0, x2: 0, y2: -14, stroke: C.ink, 'stroke-width': 3, 'stroke-linecap': 'round', transform: `rotate(${k * 120})` }, g)); svg('circle', { r: 3.5, fill: C.gold }, g); return { g, x }; }); }
      if (c.i === 3) { P.body = svg('rect', { x: -22, y: -40, width: 44, height: 12, rx: 4, fill: C.bar, stroke: C.inset }, b); P.rock = svg('path', { fill: 'none', stroke: C.ink, 'stroke-width': 2.5 }, b); P.wh = [-22, 0, 22].map(() => svg('circle', { r: 7, fill: '#2C3038', stroke: C.gold, 'stroke-width': 2 }, b)); }
      return P;
    });
    return (t) => cards.forEach((c, i) => {
      const k = ease(clamp((t - i * 0.25) / 0.6));
      c.g.setAttribute('transform', `translate(${lerp(300, c.x, k)},${lerp(60, 50, k)}) rotate(${lerp((i - 1.5) * 8, 0, k)} 86 125)`);
      c.g.setAttribute('opacity', k);
      const u = ((t * 0.28 + i * 0.13) % 1), x = 36 + u * 104, y = Math.min(groundY(x - 14), groundY(x + 14));
      const tilt = (groundY(x + 14) - groundY(x - 14)) * 0.9;
      c.bot.setAttribute('transform', `translate(${x},${y}) rotate(${tilt})`);
      const P = parts[i];
      if (P.w) P.w.forEach((w, k2) => w.setAttribute('cy', -8 + Math.sin(t * 8 + k2) * 0.5));
      if (P.legs) P.legs.forEach((l, k2) => { const ph = t * 6 + k2 * Math.PI / 2, fx = [-18, -8, 10, 20][k2] + Math.cos(ph) * 7, fy = -Math.max(0, Math.sin(ph)) * 8; l.setAttribute('d', `M${[-18, -8, 10, 20][k2]},-32 L${fx + 3},-16 L${fx},${fy}`); });
      if (P.wh) P.wh.forEach((w, k2) => { if (w.g) w.g.setAttribute('transform', `translate(${w.x},-14) rotate(${t * 200})`); else { w.setAttribute('cx', [-22, 0, 22][k2]); w.setAttribute('cy', -7); } });
      if (P.rock) P.rock.setAttribute('d', 'M-22,-7 L-11,-26 L0,-7 M-11,-26 L22,-7 M0,-34 L-11,-26');
    });
  },
  // 3 · qualitative comparison matrix; one cell pulses with a mini ripple
  (s) => {
    const cols = ['tracked', 'legged', 'whegs', 'rocker-bogie'], rows = ['stair clearance', 'mass budget', 'number of actuators', 'mechanical complexity', 'payload stability', 'printability'];
    const marks = [[2, 3, 2, 1], [2, 1, 3, 2], [1, 3, 1, 2], [2, 3, 1, 2], [3, 2, 1, 3], [2, 2, 3, 2]];
    text(s, 20, 26, 'illustrative marks, not an assessment', { class: 'w-lbl' });
    cols.forEach((c, j) => text(s, 260 + j * 120, 52, c, { 'text-anchor': 'middle', class: 'w-chip' }));
    const cells = [];
    rows.forEach((r, i) => {
      const y = 86 + i * 38;
      text(s, 20, y + 5, r, { class: 'w-row' });
      svg('line', { x1: 20, x2: 740, y1: y + 18, y2: y + 18, stroke: '#D6D4CD' }, s);
      cols.forEach((c, j) => { const g = svg('g', { opacity: 0 }, s); for (let d = 0; d < 3; d++) svg('circle', { cx: 244 + j * 120 + d * 16, cy: y, r: 5, fill: d < marks[i][j] ? C.ink : 'none', stroke: C.ink, 'stroke-width': 1.3 }, g); cells.push({ g, i, j }); });
    });
    const hl = svg('rect', { x: 342, y: 86 + 2 * 38 - 16, width: 76, height: 32, rx: 8, fill: 'none', stroke: C.trace, 'stroke-width': 2.5 }, s);
    const rip = svg('text', { x: 380, y: 322, 'text-anchor': 'middle', class: 'w-rip' }, s);
    return (t) => {
      cells.forEach((c, k) => c.g.setAttribute('opacity', clamp((t - 0.3 - k * 0.05) / 0.3)));
      const on = t > 2.2;
      hl.setAttribute('opacity', on ? 0.5 + 0.5 * Math.sin(t * 5) : 0);
      const seq = ['legged: actuators ↑', 'legged: actuators ↑ → mass ↑', 'legged: actuators ↑ → mass ↑ → eats the 3 kg budget'];
      rip.textContent = on ? seq[Math.min(2, Math.floor((t - 2.2) / 0.9))] : '';
    };
  },
  // 4 · compatibility graph for one candidate; one edge flashes amber
  (s) => {
    const N = [['motor', 70], ['transmission', 250], ['leg / wheel', 450], ['frame', 640]];
    text(s, 20, 30, 'one candidate, checked in turn', { class: 'w-lbl' });
    const edges = N.slice(1).map((n, i) => svg('line', { x1: N[i][1] + 60, x2: n[1] - 60, y1: 150, y2: 150, stroke: C.ink, 'stroke-width': 2.5, 'stroke-dasharray': 140, 'stroke-dashoffset': 140 }, s));
    const nodes = N.map(([l, x]) => { const g = svg('g', { opacity: 0, transform: `translate(${x},150)` }, s); svg('rect', { x: -60, y: -26, width: 120, height: 52, rx: 12, fill: '#fff', stroke: C.ink, 'stroke-width': 1.6 }, g); text(g, 0, 6, l, { 'text-anchor': 'middle', class: 'w-chip' }); return g; });
    const marks = edges.map((e, i) => text(s, (N[i][1] + N[i + 1][1]) / 2, 136, '', { 'text-anchor': 'middle', class: 'w-mark' }));
    const note = text(s, 350, 230, 'check torque at step edge', { 'text-anchor': 'middle', class: 'w-warn' });
    svg('line', { x1: 350, y1: 160, x2: 350, y2: 212, stroke: C.amber, 'stroke-dasharray': '3 3', class: 'w-noteline' }, s);
    return (t) => {
      nodes.forEach((g, i) => g.setAttribute('opacity', clamp((t - i * 0.3) / 0.4)));
      edges.forEach((e, i) => { e.setAttribute('stroke-dashoffset', 140 * (1 - clamp((t - 1 - i * 0.4) / 0.5))); if (i === 1 && t > 2.6) e.setAttribute('stroke', Math.sin(t * 7) > 0 ? C.amber : C.ink); });
      marks.forEach((m, i) => { m.textContent = t > 1.5 + i * 0.4 ? (i === 1 ? '?' : '✓') : ''; m.setAttribute('fill', i === 1 ? '#9A6B00' : C.green); });
      note.setAttribute('opacity', clamp((t - 2.6) / 0.4)); $('.w-noteline', s).setAttribute('opacity', clamp((t - 2.6) / 0.4));
    };
  },
  // 5 · a low-poly robot assembles, climbs a step, stress tint at the frame
  (s) => {
    const defs = svg('defs', {}, s), rg = svg('radialGradient', { id: 'w-st' }, defs);
    svg('stop', { offset: 0, 'stop-color': C.red, 'stop-opacity': 0.9 }, rg); svg('stop', { offset: 1, 'stop-color': C.red, 'stop-opacity': 0 }, rg);
    svg('path', { d: 'M40,280 H380 V220 H720', fill: 'none', stroke: C.ink, 'stroke-width': 2.5 }, s);
    text(s, 40, 312, 'simulation · one rough model', { class: 'w-lbl' });
    const bot = svg('g', {}, s);
    const parts = [
      svg('polygon', { points: '-70,-70 60,-78 74,-46 -64,-40', fill: C.bar, stroke: C.inset, 'stroke-width': 2 }, bot),
      ...[-50, -24, 28, 54].map((x) => svg('polygon', { points: `${x - 6},-44 ${x + 6},-44 ${x + 4},0 ${x - 4},0`, fill: '#9FA2A5', stroke: C.inset, 'stroke-width': 1.5 }, bot)),
      svg('polygon', { points: '60,-78 92,-86 96,-64 74,-58', fill: C.bar, stroke: C.inset, 'stroke-width': 2 }, bot),
    ];
    const stress = svg('circle', { cx: 50, cy: -52, r: 0, fill: 'url(#w-st)' }, bot);
    const off = parts.map((_, i) => [(i % 2 ? 1 : -1) * (80 + i * 20), -120 - i * 15]);
    return (t) => {
      parts.forEach((p, i) => { const k = ease(clamp((t - i * 0.2) / 0.6)); p.setAttribute('transform', `translate(${lerp(off[i][0], 0, k)},${lerp(off[i][1], 0, k)})`); p.setAttribute('opacity', k); });
      const u = clamp((t - 1.8) / 3.2), x = lerp(160, 470, ease(u));
      const front = x + 54 > 380 ? 1 : 0, rear = x - 50 > 380 ? 1 : 0;
      const yF = front ? 220 : 280, yR = rear ? 220 : 280, y = (yF + yR) / 2, a = Math.atan2(yF - yR, 104) * 57.3;
      bot.setAttribute('transform', `translate(${x},${y}) rotate(${a})`);
      stress.setAttribute('r', front && !rear ? 34 + 6 * Math.sin(t * 6) : t > 5 ? 22 : 0);
    };
  },
  // 6 · diagnostic card; the part thickens, the re-run passes, the loop closes
  (s) => {
    const card = svg('g', {}, s);
    svg('rect', { x: 20, y: 20, width: 430, height: 270, rx: 14, fill: '#fff', stroke: C.ink, 'stroke-width': 1.5 }, card);
    text(card, 40, 50, 'diagnostic', { class: 'w-lbl' });
    const F = [['failed load case', 'step-edge impact, front leg'], ['component', 'frame bracket'], ['location', 'fillet at the hip mount'], ['failure criterion', 'yield'], ['margin', 'below the required margin'], ['proposed fix', 'thicken the bracket wall'], ['rerun', 'static check at the step edge']];
    const rows = F.map(([k, v], i) => { const g = svg('g', { opacity: 0 }, card); text(g, 40, 82 + i * 29, k, { class: 'w-key' }); text(g, 200, 82 + i * 29, v, { class: 'w-val' }); return g; });
    text(card, 40, 300 + 8, '', {});
    const part = svg('rect', { x: 540, y: 120, width: 150, rx: 6, fill: C.bar, stroke: C.inset, 'stroke-width': 2 }, s);
    const tint = svg('circle', { cx: 560, cy: 150, r: 22, fill: C.red, opacity: 0.4 }, s);
    const res = text(s, 615, 230, '', { 'text-anchor': 'middle', class: 'w-res' });
    const loopA = svg('path', { d: 'M615,262 a40,22 0 1 1 1,0', fill: 'none', stroke: C.trace, 'stroke-width': 3, 'stroke-dasharray': 260, 'stroke-dashoffset': 260 }, s);
    return (t) => {
      rows.forEach((g, i) => g.setAttribute('opacity', clamp((t - 0.3 - i * 0.3) / 0.3)));
      const th = ease(clamp((t - 3) / 0.8));
      part.setAttribute('height', lerp(22, 44, th)); part.setAttribute('y', 140 - lerp(0, 11, th));
      tint.setAttribute('fill', th >= 1 ? C.green : C.red); tint.setAttribute('opacity', th >= 1 ? 0.3 : 0.45);
      res.textContent = t > 4.2 ? 'rerun: passes ✓' : t > 3 ? 'revising…' : 'fails';
      res.setAttribute('fill', t > 4.2 ? C.green : C.red);
      loopA.setAttribute('stroke-dashoffset', 260 * (1 - clamp((t - 4.6) / 1)));
    };
  },
];

// ============ inside a real brick ============
export async function initRealBrick() {
  const D = await fetch('/data/brick-jansen.json').then((r) => r.json());
  const plate = $('#rb-plate');
  // inline the library's own plate so its parts can be highlighted
  const svgText = await fetch('/assets/lib/linkage.jansen_leg.animated.svg').then((r) => r.text());
  const wrap = document.createElement('div'); wrap.className = 'rb-inline'; wrap.innerHTML = svgText;
  const inline = wrap.querySelector('svg');
  if (inline) { inline.setAttribute('role', 'img'); inline.setAttribute('aria-label', $('img', plate).alt); $('img', plate).replaceWith(wrap); }
  // fields → parts of the drawing (the plate tags each body by its role)
  const FIELD = {
    functions: { sel: '.trace, .tracer', why: 'walking_leg, path_generation: the foot path the leg draws' },
    input_motion: { sel: '.r-input', why: 'the crank turns continuously' },
    output_motion: { sel: '.trace, .tracer', why: 'a closed path: the foot\'s stride and lift' },
    dof: { sel: '.r-input', why: 'one input drives everything' },
    params: { sel: '.r-input', why: 'crank_mm sets the crank; scale_ratio scales every length' },
    alternatives: { sel: null, why: 'other records an agent can switch to, and when' },
    checks: { sel: '.r-moving, .r-output', why: 'closed-form limits of the upper triangle and lower rocker' },
    traits: { sel: '.s', why: 'eight parts, backdrivable, one actuator' },
  };
  const yaml = D.mechanism_yaml.split('\n');
  let field = null;
  const html = yaml.map((line) => {
    const top = line.match(/^([a-z_]+):/);
    if (top) field = FIELD[top[1]] ? top[1] : null;
    let h = esc(line)
      .replace(/^([a-z_]+):/, '<span class="k">$1</span>:')
      .replace(/(prefer_when|trade_off|target|quantity|formula|note)(:)/g, '<span class="k2">$1</span>$2');
    return field ? `<span class="f" data-f="${field}">${h}</span>` : `<span>${h}</span>`;
  });
  // group consecutive lines of the same field into one hover target
  const out = []; let open = null;
  html.forEach((l) => {
    const f = l.match(/^<span class="f" data-f="([a-z_]+)">/)?.[1];
    const inner = l.replace(/^<span[^>]*>/, '').replace(/<\/span>$/, '');
    if (f && f === open) { out[out.length - 1] += '\n' + inner; return; }
    if (open) out[out.length - 1] += '</span>';
    open = f || null;
    out.push(f ? `<span class="f" data-f="${f}" tabindex="0">${inner}` : inner);
  });
  if (open) out[out.length - 1] += '</span>';
  const pre = $('#rb-yaml');
  pre.innerHTML = out.join('\n');
  const tip = document.createElement('p'); tip.className = 'rb-why'; plate.after(tip);
  const set = (f) => {
    $$('.rb-yaml .f').forEach((e) => e.classList.toggle('on', e.dataset.f === f));
    $$('.hl', plate).forEach((e) => e.classList.remove('hl'));
    plate.classList.toggle('focus', !!(f && FIELD[f].sel));
    if (f && FIELD[f].sel) $$(FIELD[f].sel, plate).forEach((e) => e.classList.add('hl'));
    tip.textContent = f ? `${f}: ${FIELD[f].why}` : '';
  };
  $$('.rb-yaml .f').forEach((e) => {
    e.addEventListener('mouseenter', () => set(e.dataset.f));
    e.addEventListener('focus', () => set(e.dataset.f));
  });
  pre.addEventListener('mouseleave', () => set(null));
  // gates: the build's own results for this record
  const GATES = ['mobility', 'closure', 'continuity', 'cycle', 'closed_form', 'frame', 'contact', 'text'];
  const res = Object.fromEntries(D.gates.map((g) => [g.gate, g]));
  $('#rb-gates').innerHTML = GATES.map((g) => {
    const r = res[g];
    if (!r) return `<li class="pass"><code>${g}</code><span>passed at publication (checked once on the text, not per variant)</span></li>`;
    return `<li class="${r.passed ? 'pass' : 'fail'}"><code>${g}</code><span>${esc(r.detail)}</span></li>`;
  }).join('');
  $('#rb-from').textContent = `Gate results from ${D.recorded_from}.`;
}

// ============ change a parameter (real kinematics, sampled across the range) ============
export async function initParam() {
  const D = await fetch('/data/fourbar-sweep.json').then((r) => r.json());
  const s = $('#param-svg'), range = $('#param-range'), N = D.steps.length;
  range.max = N - 1;
  range.value = (N - 1) / 2;
  $('#param-call').textContent = D.call;
  $('#param-n').textContent = N;
  $('#param-from').textContent = `${D.recorded_from}.`;
  // view: mm → svg, y up
  const p = D.params, S = 2.25, OX = 150, OY = 200;
  const X = (x) => OX + x * S, Y = (y) => OY - y * S;
  svg('line', { x1: X(-20), x2: X(p.ground_mm + 20), y1: Y(0), y2: Y(0), stroke: '#C9C6BE', 'stroke-width': 2, 'stroke-dasharray': '5 5' }, s);
  const curve = svg('path', { fill: 'none', stroke: '#B4239C', 'stroke-width': 2, 'stroke-dasharray': '2 4', 'stroke-linecap': 'round' }, s);
  const coupler = svg('polygon', { fill: '#C3C9D2', stroke: C.ink, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, s);
  const crank = svg('line', { stroke: '#F2711C', 'stroke-width': 9, 'stroke-linecap': 'round' }, s);
  const rocker = svg('line', { stroke: '#2177D9', 'stroke-width': 9, 'stroke-linecap': 'round' }, s);
  const pins = [0, 1, 2, 3].map(() => svg('circle', { r: 5, fill: C.paper, stroke: C.ink, 'stroke-width': 1.8 }, s));
  const tracer = svg('circle', { r: 5, fill: '#B4239C' }, s);
  [[0, 0], [p.ground_mm, 0]].forEach(([x, y]) => svg('path', { d: `M${X(x) - 10},${Y(y) + 14} L${X(x)},${Y(y)} L${X(x) + 10},${Y(y) + 14} Z`, fill: '#DCD7CB', stroke: C.ink, 'stroke-width': 1.3 }, s));
  const lerpPt = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  let val = +range.value;
  const read = () => {
    const i0 = Math.floor(val), i1 = Math.min(N - 1, i0 + 1), k = val - i0, a = D.steps[i0], b = D.steps[i1];
    return { a, b, k, i0, i1, crank: lerp(a.crank_mm, b.crank_mm, k) };
  };
  const label = () => {
    const r = read();
    $('#param-val').textContent = `${r.crank.toFixed(1)} mm`;
    const swing = lerp(r.a.rocker_max_deg - r.a.rocker_min_deg, r.b.rocker_max_deg - r.b.rocker_min_deg, r.k);
    $('#param-swing').textContent = `${swing.toFixed(1)}°`;
    const ok = r.a.passed && r.b.passed;
    $('#param-gates').textContent = ok ? 'all passed at the neighbouring solved values' : 'a check fails here';
    range.setAttribute('aria-valuetext', `crank ${r.crank.toFixed(1)} millimetres, rocker swing ${swing.toFixed(1)} degrees`);
    const cv = r.a.coupler_curve.map((q, j) => lerpPt(q, r.b.coupler_curve[j] || q, r.k));
    curve.setAttribute('d', cv.map((q, j) => `${j ? 'L' : 'M'}${X(q[0]).toFixed(1)},${Y(q[1]).toFixed(1)}`).join('') + 'Z');
  };
  const draw = (t) => {
    const r = read(), F = r.a.frames.length, u = ((t * 0.35) % 1) * F, f0 = Math.floor(u) % F, f1 = (f0 + 1) % F, kf = u - Math.floor(u);
    const fa = lerpPt(r.a.frames[f0], r.a.frames[f1], kf), fb = lerpPt(r.b.frames[f0], r.b.frames[f1], kf), q = lerpPt(fa, fb, r.k);
    const A2 = [X(0), Y(0)], B = [X(q[0]), Y(q[1])], Cc = [X(q[2]), Y(q[3])], P = [X(q[4]), Y(q[5])], D2 = [X(p.ground_mm), Y(0)];
    crank.setAttribute('x1', A2[0]); crank.setAttribute('y1', A2[1]); crank.setAttribute('x2', B[0]); crank.setAttribute('y2', B[1]);
    rocker.setAttribute('x1', D2[0]); rocker.setAttribute('y1', D2[1]); rocker.setAttribute('x2', Cc[0]); rocker.setAttribute('y2', Cc[1]);
    coupler.setAttribute('points', `${B} ${Cc} ${P}`);
    [A2, B, Cc, D2].forEach((pt, i) => { pins[i].setAttribute('cx', pt[0]); pins[i].setAttribute('cy', pt[1]); });
    tracer.setAttribute('cx', P[0]); tracer.setAttribute('cy', P[1]);
  };
  range.addEventListener('input', () => { val = +range.value; label(); if (reduced) draw(0.2); });
  label(); draw(0.2);
  if (!reduced) loop($('#param'), draw);
}
