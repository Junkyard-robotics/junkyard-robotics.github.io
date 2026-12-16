// The worked example (#agents). The seven steps are plain HTML written at build time from the recorded
// file (scripts/workflow-html.mjs); this adds what needs a script: the Stations control in step 5, the
// Geneva drive drawn from the recorded motion for each slot count, the Pause button, the copy buttons,
// and the "Show the call" disclosures open on wide screens. No typing effect, no autoplay of text.
import { $, $$, svg, loop, reduced } from './util.js';

const GENEVA = 'cam_intermittent.geneva_drive';
const WANT = { stations: 6, still: 60 };
const D2R = Math.PI / 180;

export async function initWorkflow() {
  // the calls: open on wide screens, behind "Show the call" on phones
  const wide = matchMedia('(min-width: 901px)');
  const openCalls = () => $$('#wx .wx-call').forEach((d) => { d.open = wide.matches; });
  openCalls(); wide.addEventListener('change', openCalls);
  initCopy();

  const W = await fetch('/data/workflow-turntable.json').then((r) => r.json());
  const sims = Object.fromEntries(W.steps
    .filter((s) => s.tool === 'simulate_mechanism' && s.arguments.id === GENEVA && !s.answer.error && s.answer.trajectory)
    .map((s) => [s.arguments.params.slots_count, s.answer]));
  if (!Object.keys(sims).length) return;
  const fig = $('#wx-try'); fig.hidden = false;
  const range = $('#wx-slots'), out = $('#wx-slots-out'), svgEl = $('#wx-svg'), pause = $('#wx-pause');
  let model = null, paused = reduced, t = 0;

  function build(n) {
    const a = sims[n], g = a.computed.genevas[0], crank = a.params.crank_mm;
    // geometry as the library computes it: centre distance = crank / sin(180°/n), wheel radius = crank / tan(180°/n)
    const C = crank / Math.sin(Math.PI / n), R = g.wheel_radius_mm, inner = C - crank;
    const tr = a.trajectory, ins = tr.inputs, wheel = tr.outputs.wheel_angle_deg;
    // the recorded crank angle is matched to the drawing by the frame where the wheel moves fastest:
    // there the pin points at the wheel's centre and sits deepest in a slot
    let k = 1, best = -1;
    for (let i = 1; i < wheel.length; i++) { const v = Math.abs(wheel[i] - wheel[i - 1]); if (v > best) { best = v; k = i; } }
    const inMid = (ins[k] + ins[k - 1]) / 2, wMid = (wheel[k] + wheel[k - 1]) / 2;
    // which way the crank turns in the drawing: the way that keeps the pin in its slot while the wheel moves
    const pinAt = (sgn, i) => { const th = sgn * (ins[i] - inMid) * D2R; return [crank * Math.cos(th), crank * Math.sin(th)]; };
    const slotAng = (i) => (180 + (wheel[i] - wMid)) * D2R;
    const err = (sgn) => { let e = 0; for (let d = -3; d <= 3; d++) { const i = Math.min(wheel.length - 1, Math.max(0, k + d)); const [px, py] = pinAt(sgn, i); const a2 = Math.atan2(py, px - C); e += Math.abs(Math.sin(a2 - slotAng(i))); } return e; };
    const sgn = err(1) <= err(-1) ? 1 : -1;
    const s = 70 / (C + R);
    svgEl.replaceChildren();
    svgEl.setAttribute('viewBox', `${-(crank * 1.5) * s - 10} ${-R * s - 10} ${(C + R + crank * 1.5) * s + 20} ${2 * R * s + 20}`);
    const wheelG = svg('g', { class: 'wx-wheel' }, svgEl);
    svg('circle', { cx: 0, cy: 0, r: R * s, class: 'wx-disc' }, wheelG);
    for (let j = 0; j < n; j++) {
      const a3 = (360 / n) * j;
      svg('rect', { x: inner * s, y: -crank * 0.09 * s, width: (R - inner) * s + 2, height: crank * 0.18 * s, rx: crank * 0.09 * s, class: 'wx-slot', transform: `rotate(${a3})` }, wheelG);
    }
    svg('circle', { cx: 0, cy: 0, r: 3, class: 'wx-hub' }, wheelG);
    const crankG = svg('g', {}, svgEl);
    const arm = svg('line', { x1: 0, y1: 0, x2: 0, y2: 0, class: 'wx-arm' }, crankG);
    const pin = svg('circle', { r: crank * 0.075 * s, class: 'wx-pin' }, crankG);
    svg('circle', { cx: 0, cy: 0, r: 3.5, class: 'wx-hub' }, crankG);
    return { n, a, g, frames: ins.length, s, C, sgn, pinAt, slotAng, wheelG, arm, pin };
  }
  function draw(m, f) {
    const i = Math.floor(f) % m.frames;
    const [px, py] = m.pinAt(m.sgn, i);
    m.wheelG.setAttribute('transform', `translate(${m.C * m.s} 0) rotate(${m.slotAng(i) / D2R})`);
    m.arm.setAttribute('x2', px * m.s); m.arm.setAttribute('y2', py * m.s);
    m.pin.setAttribute('cx', px * m.s); m.pin.setAttribute('cy', py * m.s);
  }
  function show(n) {
    model = build(n);
    const still = 100 * (1 - model.g.motion_fraction), meets = model.g.slots === WANT.stations && still >= WANT.still;
    out.textContent = n;
    $('#wx-step-out').textContent = `${+model.g.step_deg.toFixed(1)}°`;
    $('#wx-still-out').textContent = `${still.toFixed(1)}% of each turn`;
    const v = $('#wx-verdict');
    v.textContent = meets ? 'Meets the request.' : `Does not meet the request: ${model.g.slots !== WANT.stations ? `${model.g.slots} stations, not ${WANT.stations}` : `still less than ${WANT.still}% of each turn`}.`;
    v.className = `wx-verdict ${meets ? 'yes' : 'no'}`;
    draw(model, t * model.frames / 3);
  }
  range.addEventListener('input', () => show(+range.value));
  show(+range.value);
  // turns only while visible; Pause stops it; with reduced motion it stays still
  pause.textContent = paused ? 'Play' : 'Pause';
  pause.setAttribute('aria-pressed', String(paused));
  pause.addEventListener('click', () => { paused = !paused; pause.textContent = paused ? 'Play' : 'Pause'; pause.setAttribute('aria-pressed', String(paused)); });
  let last = 0;
  loop(fig, (lt) => { const dt = Math.max(0, lt - last); last = lt; if (!paused) t += dt; draw(model, (t / 3) * model.frames); });
}

function initCopy() {
  for (const b of $$('button.copy[data-copy]')) {
    b.addEventListener('click', async () => {
      const text = $(`#${b.dataset.copy}`).textContent;
      try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; }
      catch {
        const r = document.createRange(); r.selectNodeContents($(`#${b.dataset.copy}`));
        getSelection().removeAllRanges(); getSelection().addRange(r); b.textContent = 'Selected: press Ctrl+C';
      }
      setTimeout(() => { b.textContent = 'Copy'; }, 2000);
    });
  }
}
