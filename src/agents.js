// Section 5: how an agent reaches the bricks. The pathway diagram, then a live demo whose command and
// answer are real: public/data/agent-demo.json is the library's own answer to the query, recorded with
// scripts/record-agent-demo.sh (the MCP tool search_mechanisms and `junkyard search --json` agree).
import { $, svg, loop, once, clamp, lerp, reduced, sleep, loadLibrary } from './util.js';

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

export async function initDemo() {
  const demo = $('#demo'), need = $('#demo-need'), cmd = $('#demo-cmd'), res = $('#demo-result');
  const tabs = $('#demo-tabs'), raw = $('#demo-raw'), tCard = $('#tab-card'), tRaw = $('#tab-raw');
  const [data, lib] = await Promise.all([fetch('/data/agent-demo.json').then((r) => r.json()), loadLibrary().catch(() => null)]);
  // The card shows the real ranking: the top answer, then the other results whose output motion is the
  // same as the top one (with their real rank). Results with a different output are named, not hidden.
  const ranked = data.results.map((r, i) => ({ ...r, rank: i + 1 }));
  const top = ranked[0];
  const alts = ranked.slice(1).filter((r) => r.output_motion === top.output_motion).slice(0, 2);
  const other = ranked.slice(1, alts.length ? alts[0].rank - 1 : 4).filter((r) => r.output_motion !== top.output_motion);
  const plate = lib?.featured.find((m) => m.id === top.id)?.plate;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const human = (m) => m.replace(/_/g, ' ');
  const call = data.call;
  const callHTML = `<span class="c"># MCP tool call. CLI: ${esc(data.cli)}</span>\n<span class="k">${call.tool}</span>(\n  query=<span class="s">"${esc(call.arguments.query)}"</span>,\n  limit=${call.arguments.limit}\n)\n<span class="c"># read as: ${esc(data.resolution.motions.input.join(', '))} → ${esc(data.resolution.motions.output.join(', '))}</span>`;
  const more = alts.length || other.length;
  res.innerHTML = `
    <div class="plate">${plate ? `<img src="/${plate}" alt="${esc(top.canonical_name)}: computed motion" width="120" height="120">` : ''}</div>
    <div>
      <span class="rank">#1 · match ${esc(top.match)} (${top.match_percent}%)</span>
      <small class="match-note">Match: how closely this mechanism fits the request.</small>
      <h3>${esc(top.canonical_name)}</h3>
      <p class="why">${esc(top.summary)}<br><small>${esc(human(top.input_motion))} → ${esc(human(top.output_motion))}</small></p>
      ${more ? `<details class="demo-more"><summary>Other results (${alts.length + other.length})</summary>
      <ul class="alts">${alts.map((a) => `<li><b>#${a.rank} ${esc(a.canonical_name)}</b> · ${esc(a.match)} (${a.match_percent}%) — ${esc(a.summary)}</li>`).join('')}</ul>
      ${other.length ? `<p class="why"><small>Ranks ${other.map((o) => o.rank).join(', ')} (${esc([...new Set(other.map((o) => o.canonical_name))].join(', '))}) turn rotation into ${esc(human(other[0].output_motion))} motion, not steps: the match level tells the agent how far to trust each answer.</small></p>` : ''}
      </details>` : ''}
    </div>
    <p class="disc">${esc(data.disclaimer)} · ${esc(data.recorded_from.split(',')[0])}</p>`;
  // Wide screens show every result; phones show the top one and keep the rest behind "Other results".
  const details = $('.demo-more', res), wide = matchMedia('(min-width: 901px)');
  const syncMore = () => { if (details) details.open = wide.matches; };
  syncMore(); wide.addEventListener('change', syncMore);
  // "Raw result": the exact payload the CLI printed (same function as the MCP tool), not a mock-up
  if (data.raw) $('#demo-raw-code').textContent = JSON.stringify(data.raw, null, 2);
  else tRaw.hidden = true; // never show a payload that wasn't recorded
  // Every part keeps its final size from the first paint: the typed text has an invisible copy of its
  // final state behind it, and the result and tabs are only made visible. Nothing below moves.
  const plain = callHTML.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  $('#demo-cmd-size').innerHTML = callHTML;
  const replay = $('#demo-replay');
  const show = (which) => {
    const isRaw = which === 'raw';
    tCard.setAttribute('aria-selected', String(!isRaw)); tRaw.setAttribute('aria-selected', String(isRaw));
    tCard.tabIndex = isRaw ? -1 : 0; tRaw.tabIndex = isRaw ? 0 : -1;
    res.classList.toggle('off', isRaw); raw.hidden = !isRaw;
  };
  let token = 0;
  const finish = () => {
    token++;
    need.textContent = need.dataset.text; need.classList.add('done');
    cmd.innerHTML = callHTML;
    demo.classList.add('done'); res.classList.add('in');
    replay.disabled = false;
  };
  const pick = (which) => { if (!demo.classList.contains('done')) finish(); show(which); };
  tCard.addEventListener('click', () => pick('card'));
  tRaw.addEventListener('click', () => pick('raw'));
  tabs.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const r = tRaw.getAttribute('aria-selected') !== 'true' && !tRaw.hidden;
    pick(r ? 'raw' : 'card'); (r ? tRaw : tCard).focus();
  });
  // Plays once when the demo comes into view, then keeps the finished result. "Replay" plays it again.
  const play = async () => {
    const my = ++token, live = () => my === token;
    replay.disabled = true;
    show('card');
    demo.classList.remove('done'); res.classList.remove('in');
    cmd.textContent = ''; need.textContent = ''; need.classList.remove('done');
    for (let i = 1; i <= need.dataset.text.length && live(); i++) { need.textContent = need.dataset.text.slice(0, i); await sleep(1000 / 26); }
    if (!live()) return;
    need.classList.add('done');
    await sleep(400);
    for (let i = 1; i <= plain.length && live(); i += 2) { cmd.textContent = plain.slice(0, i); await sleep(14); }
    if (!live()) return;
    await sleep(300);
    if (live()) finish();
  };
  replay.addEventListener('click', () => { if (reduced) finish(); else play(); });
  if (reduced) { finish(); return; }
  replay.disabled = true;
  once(demo, play, 0.35);
}
