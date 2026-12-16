import { $, $$, svg, loop, once, clamp, lerp, ease, reduced, sleep, typeText, loadLibrary } from './util.js';

// ---------- 2 · the shift: two lanes ----------
export function initShift() {
  const lanes = $('#lanes');
  const [sw, hw] = $$('.type', lanes);
  const run = async () => {
    if (reduced) { lanes.classList.add('play', 'fixed'); sw.textContent = sw.dataset.text; hw.textContent = hw.dataset.text; return; }
    lanes.classList.remove('play', 'stall', 'fixed');
    sw.textContent = hw.textContent = '';
    await sleep(200);
    lanes.classList.add('play');
    typeText(sw, sw.dataset.text, 30);
    await typeText(hw, hw.dataset.text, 30);
    await sleep(1600);
    lanes.classList.add('stall');
    await sleep(2600);
    lanes.classList.add('fixed');
  };
  once(lanes, run, 0.4);
}

// ---------- 3 · a shape is not a machine ----------
export function initChecks() {
  const s = $('#checks-svg'), items = $$('#check-list li'), qs = $('#questions');
  const d = svg('defs', {}, s);
  const g = svg('radialGradient', { id: 'stress', cx: 176, cy: 196, r: 1, gradientUnits: 'userSpaceOnUse' }, d);
  [['0', '#D2452B'], ['.25', '#F08A2E'], ['.5', '#E3C443'], ['.75', '#5BBF7A'], ['1', '#3A6FD8']].forEach(([o, c]) => svg('stop', { offset: o, 'stop-color': c }, g));
  const BR = 'M140,90 H166 V176 Q166,198 188,198 H330 V224 H140 Z';
  const clip = svg('clipPath', { id: 'brclip' }, d); svg('path', { d: BR }, clip);
  svg('rect', { x: 0, y: 240, width: 520, height: 1, fill: '#D6D4CD' }, s);

  const ghost = svg('path', { d: 'M153,94 A118,118 0 0 0 94,109.8', fill: 'none', stroke: '#F39A33', 'stroke-width': 3, 'stroke-dasharray': '6 6', opacity: 0 }, s);
  const plate = svg('rect', { x: 110, y: 224, width: 260, height: 16, rx: 2, fill: '#B9B9B6', stroke: '#6F7378', opacity: 0 }, s);
  const part = svg('g', {}, s);
  const wire = svg('path', { d: BR, fill: 'none', stroke: '#1F2023', 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, part);
  const shaded = svg('path', { d: BR, fill: '#C4C4C1', stroke: '#6F7378', 'stroke-width': 1.5, opacity: 0 }, part);
  const heat = svg('rect', { x: 130, y: 80, width: 210, height: 150, fill: 'url(#stress)', 'clip-path': 'url(#brclip)', opacity: 0 }, part);
  svg('circle', { cx: 153, cy: 110, r: 6, fill: '#ECEAE4', stroke: '#6F7378' }, part);
  const tip = svg('circle', { cx: 153, cy: 96, r: 4, fill: '#F39A33', opacity: 0 }, part);
  const bolt = svg('g', { opacity: 0 }, s); svg('rect', { x: 290, y: 196, width: 20, height: 6, rx: 1.5, fill: '#1A1A1A' }, bolt); svg('rect', { x: 296, y: 202, width: 8, height: 34, fill: '#8A8D90' }, bolt);
  const tool = svg('g', { opacity: 0 }, s); svg('line', { x1: 300, y1: 20, x2: 300, y2: 192, stroke: '#F39A33', 'stroke-width': 2, 'stroke-dasharray': '5 5' }, tool);
  const drv = svg('g', {}, tool); svg('rect', { x: 294, y: -40, width: 12, height: 40, rx: 3, fill: '#2C3038' }, drv); svg('rect', { x: 298.5, y: 0, width: 3, height: 18, fill: '#8A8D90' }, drv);
  const arrow = svg('g', { opacity: 0 }, s); svg('path', { d: 'M60,104 H120 V96 L138,110 L120,124 V116 H60 Z', fill: '#D2452B' }, arrow);
  const lbl = svg('text', { x: 506, y: 40, 'text-anchor': 'end', style: 'font: 600 13px var(--mono); fill: #5E6063' }, s);
  const traceLine = svg('path', { fill: 'none', stroke: '#1F2023', 'stroke-width': 2, opacity: 0 }, s);
  const step = (i) => items.forEach((li, k) => li.classList.toggle('on', k === i));
  const op = (el, v) => el.setAttribute('opacity', v);

  const END = 14.5;
  function frame(t) {
    t %= END;
    // 0 · geometry: wireframe, then shaded
    op(shaded, ease(clamp((t - 0.6) / 0.8))); op(wire, 1 - clamp((t - 1.2) / 0.4));
    // 1 · motion: rotate about the base hole along the required path
    const m = t > 1.8 && t < 5 ? Math.sin(((t - 1.8) / 3.2) * Math.PI) : 0;
    const ang = -24 * m;
    part.setAttribute('transform', `rotate(${ang} 153 212)`);
    op(ghost, t > 1.8 && t < 5.2 ? 1 : 0); op(tip, t > 1.8 && t < 5.2 ? 1 : 0);
    if (t > 1.8 && t < 5.2) {
      const pts = []; const u = clamp((t - 1.8) / 1.6);
      for (let k = 0; k <= 30 * u; k++) { const a = (-24 * Math.sin((k / 30) * Math.PI / 2)) * Math.PI / 180, x = 153 + (153 - 153) * Math.cos(a) - (96 - 212) * Math.sin(a), y = 212 + (153 - 153) * Math.sin(a) + (96 - 212) * Math.cos(a); pts.push(`${k ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`); }
      traceLine.setAttribute('d', pts.join('')); op(traceLine, 1);
    } else op(traceLine, 0);
    // 2 · load: arrow pushes, stress map spreads from the fillet
    const L = clamp((t - 5.4) / 2.6);
    op(arrow, t > 5.2 && t < 8.8 ? 1 : 0);
    op(heat, t > 5.4 && t < 8.8 ? 0.92 : 0);
    g.setAttribute('r', 10 + 190 * ease(L));
    // 3 · assembly: exploded view, parts fly together, tool path
    const ex = t > 8.8 && t < 13.4 ? (t < 10 ? ease(clamp((t - 8.8) / 0.6)) : 1 - ease(clamp((t - 10.4) / 1))) : 0;
    op(plate, t > 8.6 && t < 14 ? 1 : 0); op(bolt, t > 8.8 && t < 14 ? 1 : 0);
    if (t > 8.8) part.setAttribute('transform', `translate(0,${-40 * ex})`);
    bolt.setAttribute('transform', `translate(0,${-100 * ex - (t > 8.8 && t < 11.4 ? 0 : 0)})`);
    const dr = clamp((t - 11.5) / 1.2);
    op(tool, t > 11.3 && t < 14 ? 1 : 0); drv.setAttribute('transform', `translate(0,${lerp(40, 172, ease(dr))})`);
    // caption and list
    const i = t < 1.8 ? 0 : t < 5.2 ? 1 : t < 8.8 ? 2 : 3;
    step(i);
    lbl.textContent = ['generated geometry ✓', 'required path vs actual', 'max stress at the fillet', 'tool access ✓'][i];
  }
  if (reduced) { frame(7.6); items.forEach((li) => li.classList.add('on')); qs.classList.add('show'); return; }
  loop($('#checks'), frame);
  once(qs, () => qs.classList.add('show'), 0.4);
}

// ---------- 6 · the loop ----------
export function initLoop() {
  const s = $('#loop-svg');
  const O = [260, 232], R = 168;
  svg('circle', { cx: O[0], cy: O[1], r: R, class: 'l-ring' }, s);
  const arc = svg('path', { class: 'l-arc' }, s);
  const names = ['Requirements', 'Select mechanism', 'Generate CAD', 'Simulate', 'Evaluate'];
  const angs = names.map((_, i) => -Math.PI / 2 + (i * 2 * Math.PI) / 5);
  const nodes = names.map((n, i) => {
    const [x, y] = [O[0] + R * Math.cos(angs[i]), O[1] + R * Math.sin(angs[i])];
    const g = svg('g', { class: 'l-node', transform: `translate(${x},${y})` }, s);
    const w = n.length * 7.4 + 22;
    svg('rect', { x: -w / 2, y: -17, width: w, height: 34, rx: 17 }, g);
    svg('text', { y: 5 }, g).textContent = n;
    return g;
  });
  // revise arrow: from Evaluate back across to Select
  svg('path', { d: `M${O[0] + R * Math.cos(angs[4]) + 10},${O[1] + R * Math.sin(angs[4]) + 22} Q${O[0] - 20},${O[1] + 30} ${O[0] + R * Math.cos(angs[1]) - 30},${O[1] + R * Math.sin(angs[1]) + 22}`, fill: 'none', stroke: '#1F2023', 'stroke-width': 1.5, 'stroke-dasharray': '5 4', 'marker-end': 'url(#la)' }, s);
  const d = svg('defs', {}, s), mk = svg('marker', { id: 'la', viewBox: '0 0 6 6', refX: 3, refY: 3, markerWidth: 7, markerHeight: 7, orient: 'auto' }, d); svg('path', { d: 'M0 0 L6 3 L0 6 z', fill: '#1F2023' }, mk);
  svg('text', { x: O[0] - 46, y: O[1] + 66, class: 'l-small' }, s).textContent = 'revise';
  // build & test exit
  const ex = svg('g', {}, s);
  svg('path', { d: `M${O[0] + R * Math.cos(angs[3]) - 10},${O[1] + R * Math.sin(angs[3]) + 18} L${O[0] - 137},446`, stroke: '#9A9A96', 'stroke-width': 1.5, 'stroke-dasharray': '3 4', fill: 'none' }, ex);
  svg('rect', { x: O[0] - 150, y: 446, width: 26, height: 18, rx: 3, fill: 'none', stroke: '#9A9A96', 'stroke-dasharray': '3 3' }, ex);
  svg('text', { x: O[0] - 116, y: 453, class: 'l-small' }, ex).textContent = 'build & test →';
  svg('text', { x: O[0] - 116, y: 468, class: 'l-small' }, ex).textContent = 'physical validation: not yet done';
  const dot = svg('circle', { r: 8, fill: '#F39A33', stroke: '#1A1A1A', 'stroke-width': 2.5 }, s);
  // the leg link at the centre
  const link = svg('g', { transform: `translate(${O[0]},${O[1] - 18})` }, s);
  const body = svg('path', {}, link), pocket = svg('rect', { y: -5, height: 10, rx: 5, fill: '#ECEAE4' }, link);
  [-50, 50].forEach((x) => { svg('circle', { cx: x, cy: 0, r: 8, fill: '#ECEAE4', stroke: '#6F7378', 'stroke-width': 1.5 }, link); });
  const r1 = svg('text', { x: O[0] - 84, y: O[1] + 26, class: 'l-read' }, s), r2 = svg('text', { x: O[0] - 84, y: O[1] + 42, class: 'l-read' }, s), r3 = svg('text', { x: O[0] - 84, y: O[1] + 58, class: 'l-read' }, s);
  svg('text', { x: O[0] - 84, y: O[1] + 80, class: 'l-small' }, s).textContent = 'illustrative numbers';
  // laps: (half-thickness at the middle, colour, mass g, stress ratio, status)
  const laps = [[5, '#D2452B', 18, 1.42, 'fails: too thin'], [16, '#2E9E5B', 41, 0.48, 'OK, but heavy'], [16, '#2E9E5B', 24, 0.81, 'OK, lighter']];
  const LAP = 5.5;
  let shownLap = -1;
  function frame(t) {
    const lap = Math.floor(t / LAP) % 3, u = (t % LAP) / LAP;
    const a = -Math.PI / 2 + u * 2 * Math.PI;
    dot.setAttribute('cx', O[0] + R * Math.cos(a)); dot.setAttribute('cy', O[1] + R * Math.sin(a));
    const end = [O[0] + R * Math.cos(a), O[1] + R * Math.sin(a)];
    arc.setAttribute('d', `M${O[0]},${O[1] - R} A${R},${R} 0 ${u > 0.5 ? 1 : 0} 1 ${end[0].toFixed(1)},${end[1].toFixed(1)}`);
    const cur = Math.floor(u * 5 + 0.1) % 5;
    nodes.forEach((n, i) => n.classList.toggle('on', i === cur));
    // the part updates after "Evaluate" of the previous lap
    if (lap !== shownLap) {
      shownLap = lap;
      const [h, col, mass, ratio, status] = laps[lap];
      body.setAttribute('d', `M-50,-16 Q0,${-h * 2 + 16} 50,-16 A16,16 0 0 1 50,16 Q0,${h * 2 - 16} -50,16 A16,16 0 0 1 -50,-16 Z`);
      body.setAttribute('fill', col); body.setAttribute('fill-opacity', 0.85); body.setAttribute('stroke', '#1F2023');
      pocket.setAttribute('x', -26); pocket.setAttribute('width', 52); pocket.setAttribute('opacity', lap === 2 ? 1 : 0);
      r1.textContent = `mass ............ ${mass} g`;
      r2.textContent = `max stress / allowable  ${ratio.toFixed(2)}`;
      r3.textContent = `status .......... ${status}`;
    }
  }
  if (reduced) { frame(LAP * 2 + 0.1); return; }
  loop($('.loop-fig'), frame);
}

// ---------- 8 · what exists today ----------
export async function initToday() {
  const lib = await loadLibrary().catch(() => null);
  const counts = lib?.counts;
  // every [data-count] on the page shows the library's figure; only the large figures count up,
  // numbers inside sentences show their final value at once (never "0 of 0")
  if (counts) $$('[data-count]').forEach((b) => { const v = counts[b.dataset.count]; if (v != null) b.textContent = v; });
  const stats = $$('.stat b[data-count]');
  const countUp = () => stats.forEach((b) => {
    const to = +b.textContent, t0 = performance.now();
    const step = (now) => { const u = clamp((now - t0) / 1400); b.textContent = Math.round(to * ease(u)); if (u < 1) requestAnimationFrame(step); };
    if (!reduced) requestAnimationFrame(step);
  });
  // the home page has the figures and the carousel, more.html#evidence the figures and the benchmark:
  // each part runs only if its element is on the page
  const statsEl = $('.stats');
  if (statsEl) once(statsEl, countUp, 0.5);
  const bench = $('#bench');
  if (bench) { if (reduced) bench.classList.add('show'); else once(bench, () => bench.classList.add('show'), 0.5); }

  const car = $('#carousel');
  if (!car) return;
  for (const m of lib?.featured ?? []) {
    const a = document.createElement('a');
    a.className = 'mech'; a.href = m.page;
    a.innerHTML = `<span class="chip live">Live</span><img src="/${m.plate}" alt="${m.name}: computed motion" loading="lazy" width="240" height="240"><h4>${m.name}</h4><p>${m.summary}</p>`;
    car.appendChild(a);
  }
  if (counts) {
    const more = document.createElement('p'); more.className = 'more';
    more.innerHTML = `<a class="link" href="https://junkyard-robotics.github.io/Junkyard-library/">See all ${counts.ready} mechanisms →</a>`;
    car.after(more);
  }
}

// ---------- the ten-stage ladder: on phones the planned stages fold behind one button ----------
// Without JavaScript every stage stays visible: the button and the folding exist only once this runs.
export function initLadder() {
  const list = $('#ladder'), more = $('#ladder-more');
  const n = $$('li.planned', list).length;
  list.classList.add('collapsible');
  more.hidden = false;
  more.addEventListener('click', () => {
    const open = list.classList.toggle('open');
    more.setAttribute('aria-expanded', String(open));
    more.textContent = open ? 'Hide planned stages' : `Show planned stages (${n})`;
  });
}

// ---------- 9 · principles ----------
export function initPrinciples() {
  const p = $('.principles');
  if (reduced) p.classList.add('show'); else once(p, () => p.classList.add('show'), 0.3);
}

// ---------- nav: highlight the section in view ----------
export function initNav() {
  const links = $$('.nav nav a');
  const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) links.forEach((a) => a.classList.toggle('on', a === map.get(e.target.id))); }), { rootMargin: '-45% 0px -50% 0px' });
  for (const id of map.keys()) { const el = document.getElementById(id); if (el) io.observe(el); }

  // phones: the section links open from a menu button next to GitHub
  const bar = $('#nav'), btn = $('.nav-menu', bar);
  if (!btn) return;
  const set = (open) => { bar.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); };
  const isOpen = () => btn.getAttribute('aria-expanded') === 'true';
  btn.addEventListener('click', () => set(!isOpen()));
  links.forEach((a) => a.addEventListener('click', () => set(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { set(false); btn.focus(); } });
  document.addEventListener('click', (e) => { if (isOpen() && !bar.contains(e.target)) set(false); });
  matchMedia('(min-width: 901px)').addEventListener('change', (m) => { if (m.matches) set(false); });
}
