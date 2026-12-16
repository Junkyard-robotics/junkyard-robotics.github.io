// more.html#connect: how an agent reaches the libraries and tools, as a diagram.
import { $, svg, loop, clamp, lerp, reduced } from './util.js';

export function initPathway() {
  const s = $('#path-svg');
  const box = (x, y, w, h, cls = 'p-box', rx = 12) => svg('rect', { x, y, width: w, height: h, rx, class: cls }, s);
  const txt = (x, y, t, cls = 'p-txt', anchor = 'middle') => { const e = svg('text', { x, y, class: cls, 'text-anchor': anchor }, s); e.textContent = t; return e; };
  // agent
  box(20, 80, 130, 70); txt(85, 112, 'Your agent'); txt(85, 132, 'any LLM or tool', 'p-small');
  // ways to connect: ghosted copies behind for the other libraries and tools, then the five real ones
  for (let k = 3; k >= 1; k--) box(230 + k * 8, 18 - k * 6, 160, 200, 'p-ghost', 14);
  box(230, 18, 160, 200, 'p-box', 14);
  txt(310, 40, 'Ways to connect', 'p-small');
  const doorNames = ['Python', 'CLI', 'MCP server', 'static JSON', 'llms.txt'];
  const doors = doorNames.map((n, i) => { const r = box(246, 50 + i * 32, 128, 26, 'p-door', 7); txt(310, 68 + i * 32, n, 'p-mono'); return r; });
  // core
  box(470, 75, 130, 80); txt(535, 110, 'One core'); txt(535, 130, 'junkyard.api', 'p-small');
  // bricks
  const bricks = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) bricks.push(svg('rect', { x: 680 + c * 66, y: 40 + r * 52, width: 58, height: 42, rx: 6, class: 'p-brick' }, s));
  // the group's name on the left, the lit library's name on the right, so they never overlap
  txt(680, 30, 'Libraries and tools', 'p-small', 'start');
  const lbl = svg('text', { x: 938, y: 30, class: 'p-small', 'text-anchor': 'end' }, s);
  // wires
  svg('path', { d: 'M150 115 H230', class: 'p-line' }, s);
  svg('path', { d: 'M390 115 H470', class: 'p-line' }, s);
  svg('path', { d: 'M600 115 H672', class: 'p-line' }, s);
  svg('path', { d: 'M810 200 V236 H85 V156', class: 'p-ret' }, s);
  txt(450, 252, 'structured answer: values, units, assumptions, evidence', 'p-mono');
  const packet = svg('circle', { r: 8, class: 'p-packet' }, s);
  const card = svg('g', { opacity: 0 }, s); svg('rect', { x: -26, y: -16, width: 52, height: 32, rx: 5, fill: '#fff', stroke: '#F39A33', 'stroke-width': 2 }, card);
  svg('line', { x1: -16, x2: 16, y1: -5, y2: -5, stroke: '#1F2023', 'stroke-width': 2 }, card); svg('line', { x1: -16, x2: 6, y1: 5, y2: 5, stroke: '#6B6D70', 'stroke-width': 2 }, card);

  const CYCLE = 5.2;
  function frame(t) {
    t = Math.max(0, t);
    const n = Math.floor(t / CYCLE), u = (t % CYCLE) / CYCLE, door = n % 5, brick = 0; // the mechanism brick is the live one
    const dy = 63 + door * 32;
    const path = [[150, 115], [230, 115], [246, dy], [374, dy], [390, 115], [470, 115], [600, 115], [680 + 29, 61]];
    // out: 0..0.55 along the path, back: 0.6..1 along the return wire as a result card
    let p;
    if (u < 0.55) {
      const k = (u / 0.55) * (path.length - 1), i = Math.floor(k), f = k - i, a = path[i], b = path[Math.min(i + 1, path.length - 1)];
      p = [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
      packet.setAttribute('opacity', 1); card.setAttribute('opacity', 0);
    } else {
      const k = clamp((u - 0.6) / 0.38), back = [[810, 200], [810, 236], [85, 236], [85, 160]], seg = k * 3, i = Math.min(2, Math.floor(seg)), f = seg - i;
      p = [lerp(back[i][0], back[i + 1][0], f), lerp(back[i][1], back[i + 1][1], f)];
      packet.setAttribute('opacity', 0); card.setAttribute('opacity', u > 0.6 ? 1 : 0);
      card.setAttribute('transform', `translate(${p[0]},${p[1]})`);
    }
    packet.setAttribute('cx', p[0]); packet.setAttribute('cy', p[1]);
    doors.forEach((d, i) => d.classList.toggle('on', i === door && u > 0.12 && u < 0.6));
    bricks.forEach((b, i) => b.classList.toggle('on', i === brick && u > 0.5 && u < 0.7));
    lbl.textContent = u > 0.5 && u < 0.75 ? 'Mechanisms (live)' : '';
  }
  // a complete first frame, so the diagram is whole even if the animation never runs
  frame(CYCLE * 0.52);
  if (reduced) return;
  loop($('.pathway'), frame);
}
