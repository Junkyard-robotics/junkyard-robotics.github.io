// #scavenger (four steps, one visual playing at a time) and the Scavenger card in #today.
// Everything comes from /data/scavenger.json, baked by scripts/bake-scavenger.py from Scavenger's
// own build output: the 3D views are its glTF renders, step 3 is a real find-for-role answer,
// step 4 is one real record, and the #today figures are counted there. Nothing is typed here.
import { $, $$, reduced, sleep, typeText, onVisible } from './util.js';

let data;
const load = () => (data ||= fetch('/data/scavenger.json').then((r) => r.json()));
const LEVEL = { envelope: 'shape and space only', light_structural: 'light loads', structural: 'load-bearing', not_allowed: 'not allowed' };
const BAND = (b) => (b ? `price band ${b.replace('under_', 'under ').replace('over_', 'over ').replace('_to_', '–')}` : 'price not recorded');
const LABEL = {
  'archetype_params.outer_diameter_mm': 'outer diameter', 'archetype_params.width_mm': 'width', mass_g: 'mass',
  'ports.seat_left.od_mm': 'bearing seat diameter', 'ports.axle.axle_d_mm': 'axle diameter', 'ports.axle.hub_width_mm': 'hub width on the axle',
};
const words = (s) => s.replace(/_/g, ' ');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---------- #today: figures from the build output only ----------
export async function initScavengerToday() {
  const d = await load();
  for (const el of $$('[data-scav]')) el.textContent = d.today[el.dataset.scav];
  $('#scav-src').innerHTML = `Counted from Scavenger's build output at <a href="${d.source.repository}/commit/${d.source.commit}"><code>${d.source.commit}</code></a>, catalog <code>${d.source.catalog_hash.slice(7, 19)}</code>.`;
}

// ---------- #scavenger ----------
export async function initScavenger() {
  const section = $('#scavenger');
  const d = await load();
  const steps = $$('.scav-step', section);
  const v = [1, 2, 3, 4].map((i) => $(`#scav-v${i}`));

  // posters before the 3D loads: Scavenger's own thumbnail
  for (const img of $$('.scav-3d img', section)) img.src = d.step1.thumb;

  // step 3 and 4 content (static markup, revealed by the animation)
  const s3 = d.step3;
  $('.scav-call', v[2]).textContent = `find_for_role("${s3.call.role}", constraints=${JSON.stringify(s3.call.where)})`;
  const hit = (r) => `<li class="${r.matched ? 'match' : 'ne'}">${r.thumb ? `<img src="${r.thumb}" alt="" width="56" height="56" loading="lazy">` : ''}<div><b>${esc(r.name)}</b>
    <span>${esc(words(r.role))} · ${esc(BAND(r.price_band))}</span>
    <span>${r.matched ? `use: ${LEVEL[r.allowed_use] || words(r.allowed_use)} · ${esc(r.checks[0]?.note || '')}` : 'load not published: not evaluated'}</span></div></li>`;
  $('.scav-hits', v[2]).innerHTML = [...s3.results, ...s3.not_evaluated].map(hit).join('');
  $('.scav-rec-name', v[3]).textContent = d.step4.name;
  $('.scav-rec', v[3]).innerHTML = d.step4.values.map((x) => x.value == null
    ? `<li class="unk"><span>${esc(LABEL[x.path] || x.path)}</span><b>unknown</b><i>no source</i></li>`
    : `<li><span>${esc(LABEL[x.path] || x.path)}</span><b>${x.value} ${esc(x.unit || '')}</b><i title="${esc(x.basis)}">${esc(x.basis)} · ${esc(x.source)}</i></li>`).join('');

  let viewers;
  const get3d = () => (viewers ||= import('./scav3d.js').then(async (m) => {
    const one = await m.objectViewer(v[0], { model: d.step1.model, nodes: [], ports: d.step1.ports });
    const two = await m.transplantViewer(v[1], d.step2);
    return { one, two };
  }));

  const reset = (i) => {
    const el = v[i];
    el.classList.remove('done');
    $$('.scav-typed', el).forEach((t) => (t.textContent = ''));
    $$('.scav-hits li, .scav-rec li', el).forEach((li) => li.classList.remove('in'));
  };
  const finish = (i, w) => {
    const el = v[i];
    el.classList.add('done');
    if (i === 0) { $('.scav-typed', el).textContent = d.step1.link; w?.one.ports(true); }
    if (i === 1) w?.two.at(1);
    if (i === 2) $('.scav-typed', el).textContent = s3.asked;
    $$('.scav-hits li, .scav-rec li', el).forEach((li) => li.classList.add('in'));
  };
  const reveal = async (items, gap) => { for (const li of items) { li.classList.add('in'); await sleep(gap); } };

  const PLAY = [
    async (w) => { await typeText($('.scav-typed', v[0]), d.step1.link, 40); await sleep(300); v[0].classList.add('done'); w.one.ports(false); w.one.turn(); await sleep(900); w.one.ports(true); await sleep(5600); },
    async (w) => { v[1].classList.add('done'); w.two.at(0); await sleep(400); await new Promise((r) => w.two.play(() => {}, r)); await sleep(1600); },
    async () => { await typeText($('.scav-typed', v[2]), s3.asked, 30); await sleep(300); v[2].classList.add('done'); await reveal($$('.scav-hits li', v[2]), 380); await sleep(3200); },
    async () => { v[3].classList.add('done'); await reveal($$('.scav-rec li', v[3]), 520); await sleep(3600); },
  ];

  if (reduced) {
    // Final frame of every step, no motion; the 3D still loads only near the viewport.
    steps.forEach((s) => s.classList.add('on'));
    onVisible(section, async (vis, e) => { if (!vis) return; const w = await get3d(); [0, 1, 2, 3].forEach((i) => finish(i, w)); }, '300px');
    [2, 3].forEach((i) => finish(i));
    return;
  }

  let visible = false, running = false, current = 0, picked = null;
  const setOn = (i) => steps.forEach((s, k) => s.classList.toggle('on', k === i));
  async function run() {
    if (running) return;
    running = true;
    const w = await get3d();
    for (let k = 0; k < 4; k++) if (k !== current) finish(k, w);
    while (visible && !document.hidden) {
      if (picked != null) { current = picked; picked = null; }
      const i = current;
      setOn(i); reset(i);
      await PLAY[i](w);
      finish(i, w);
      if (picked == null) current = (i + 1) % 4;
    }
    running = false;
  }
  steps.forEach((s, i) => s.addEventListener('click', () => { picked = i; }));
  onVisible(section, (vis) => { visible = vis; if (vis) run(); }, '0px', 0.15);
  // Fetch the models a little before the section arrives, so the first step does not wait.
  onVisible(section, (vis) => { if (vis) get3d(); }, '600px');
  document.addEventListener('visibilitychange', () => { if (!document.hidden && visible) run(); });
}
