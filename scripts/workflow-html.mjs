// The worked example (#agents), written at build time from public/data/workflow-turntable.json.
// Every value on the page comes from that recorded file (scripts/record-workflow.py); nothing is typed.
// vite.config.js puts the result in place of <!-- WORKED-EXAMPLE --> in index.html, so the seven steps
// are plain HTML: readable without JavaScript, animation or scrolling. src/workflow.js only adds the
// Stations control, the drawing and the copy buttons. scripts/check-dist.mjs reads the same file and
// checks the built page against it, using the facts below.
import { readFileSync } from 'node:fs';

const FILE = new URL('../public/data/workflow-turntable.json', import.meta.url);
export const GENEVA = 'cam_intermittent.geneva_drive';
export const WANT = { stations: 6, still: 60 }; // the request's measurable targets

export const loadWorkflow = () => JSON.parse(readFileSync(FILE, 'utf8'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const deg = (v) => `${+(+v).toFixed(1)}°`;
const pct = (v) => `${(+v).toFixed(1)}%`;

// The facts the page states, all read from the recording.
export function facts(W) {
  const steps = W.steps;
  const search = steps.find((s) => s.tool === 'search_mechanisms');
  const results = search.answer.results;
  const record = (id) => steps.find((s) => s.tool === 'get_mechanism' && s.arguments.id === id)?.answer;
  const first = results[0], second = results[1];
  const firstRec = record(first.id), geneva = record(GENEVA);
  const alt = (firstRec.alternatives || []).find((a) => a.target === GENEVA);
  const slotsParam = geneva.params.find((p) => p.name === 'slots_count');
  const sims = steps.filter((s) => s.tool === 'simulate_mechanism' && !s.answer.error);
  const bySlots = Object.fromEntries(sims.map((s) => {
    const g = s.answer.computed.genevas[0];
    const still = 100 * (1 - g.motion_fraction);
    return [s.arguments.params.slots_count, {
      slots: g.slots, step: g.step_deg, moving: 100 * g.motion_fraction, still, radius: g.wheel_radius_mm,
      crank: s.answer.params.crank_mm, passed: s.answer.passed,
      meets: g.slots === WANT.stations && still >= WANT.still,
    }];
  }));
  const error = steps.find((s) => s.tool === 'simulate_mechanism' && s.answer.error);
  return { search, results, first, second, firstRec, geneva, alt, slotsParam, bySlots, error, sims };
}

const call = (step) => `${step.tool}(${Object.entries(step.arguments).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(', ')})`;
const callBlock = (step, label = 'Show the call') => `<details class="wx-call"><summary>${label}</summary><pre><code>${esc(call(step))}</code></pre></details>`;
const matchChip = (r) => `<span class="wx-match ${esc(r.match)}">${esc(r.match)} · ${r.match_percent}%</span>`;

export function workflowHtml() {
  const W = loadWorkflow(), F = facts(W);
  const d4 = F.bySlots[F.slotsParam.default], d6 = F.bySlots[WANT.stations];
  const six = F.sims.find((s) => s.arguments.params.slots_count === WANT.stations).answer;
  const lib = W.library;
  const firstIsGeneva = F.first.id === GENEVA;
  const lead = firstIsGeneva ? F.second : F.first; // the candidate the agent reads first and turns away from

  // step 6: a short extract of the 6-slot answer; the full answer sits behind a disclosure
  const g = six.computed.genevas[0];
  const extract = {
    id: six.id, params: six.params,
    computed: { genevas: [{ slots: g.slots, step_deg: g.step_deg, motion_fraction: g.motion_fraction, wheel_radius_mm: g.wheel_radius_mm }] },
    passed: six.passed, gates: six.gates.map((x) => `${x.gate}: ${x.passed ? 'passed' : 'failed'}`),
    library_version: six.library_version, catalog_hash: six.catalog_hash, disclaimer: six.disclaimer,
  };
  const full = { ...six, trajectory: six.trajectory ? `(${six.trajectory.inputs.length} frames, in the recorded file)` : undefined };

  const todo = (t) => `<li class="todo"><i aria-hidden="true"></i>${t}</li>`;
  const ranks = F.results.map((r, i) => `<li${i < 2 ? ' class="lead"' : ''}><span class="rk">${i + 1}</span><b>${esc(r.canonical_name)}</b>${matchChip(r)}</li>`).join('');
  const simCard = (s, note) => `<div class="wx-sim ${s.meets ? 'yes' : 'no'}"><h4>${s.slots} slots</h4><dl><dt>Per step</dt><dd>${deg(s.step)}</dd><dt>Stations</dt><dd>${s.slots}</dd><dt>Still</dt><dd>${pct(s.still)} of each turn</dd></dl><p>${note}</p></div>`;
  const row = (req, res, kind, cls) => `<tr class="${cls}"><th scope="row">${req}</th><td>${res}</td><td>${kind}</td></tr>`;

  return `<ol class="wx" id="wx" data-recorded="${esc(W.recorded_on)}">
      <li class="wx-step" id="wx-1"><div class="wx-text"><span class="n">1</span><h3>The requirement</h3><p>${esc(W.request)}</p></div>
        <div class="wx-ev"><ul class="wx-list">${todo('Six stations')}${todo('Gentle start and stop')}${todo('Locked between moves')}${todo(`Still at least ${WANT.still}% of each turn`)}</ul></div></li>
      <li class="wx-step" id="wx-2"><div class="wx-text"><span class="n">2</span><h3>Search</h3><p>The agent describes the motion it needs. It doesn't name a mechanism.</p></div>
        <div class="wx-ev">${callBlock(F.search)}</div></li>
      <li class="wx-step" id="wx-3"><div class="wx-text"><span class="n">3</span><h3>Candidates</h3><p>Two mechanisms lead: ${esc(F.first.canonical_name)} and ${firstIsGeneva ? '' : 'the '}${esc(F.second.canonical_name)}. ${F.first.match === 'strong' && F.second.match === 'strong' ? 'Both are strong matches, but' : 'Both are partial matches, so'} the agent reads the records before choosing.</p></div>
        <div class="wx-ev"><ol class="wx-rank" aria-label="Search results, best first">${ranks}</ol><p class="wx-small">Match: how much of the request the record's words account for. It is not a measure of quality.</p></div></li>
      <li class="wx-step" id="wx-4"><div class="wx-text"><span class="n">4</span><h3>Inspect and choose</h3><p>${firstIsGeneva ? 'The Geneva drive leads, and its record says when to prefer it.' : `The first result's own record says to prefer a Geneva drive when the wheel must start and stop gently and be locked between steps. The agent switches.`}</p></div>
        <div class="wx-ev"><figure class="wx-quote"><blockquote>${esc(F.alt?.prefer_when ?? '')}</blockquote><figcaption><code>get_mechanism("${esc(lead.id)}")</code> → <code>alternatives.prefer_when</code>, target <code>${GENEVA}</code></figcaption></figure>
          <p class="wx-param"><code>slots_count</code>: ${esc(F.slotsParam.description)} Range ${F.slotsParam.range[0]} to ${F.slotsParam.range[1]}, default ${F.slotsParam.default}.</p></div></li>
      <li class="wx-step" id="wx-5"><div class="wx-text"><span class="n">5</span><h3>Compute</h3><p>With the default ${d4.slots} slots, the table moves ${deg(d4.step)} per turn: ${d4.slots === 4 ? 'four' : d4.slots} stations, not six. With ${d6.slots} slots it moves ${deg(d6.step)} and stands still for ${pct(d6.still)} of each turn.</p></div>
        <div class="wx-ev"><div class="wx-sims">${simCard(d4, 'Does not meet the request: wrong number of stations.')}${simCard(d6, 'Meets the request on stations and still time.')}</div>
          <p class="wx-small">Still time = 1 − <code>motion_fraction</code>, from the library's answer.</p>
          ${F.sims.filter((s) => [d4.slots, d6.slots].includes(s.arguments.params.slots_count)).map((s) => callBlock(s, `Show the call (${s.arguments.params.slots_count} slots)`)).join('')}
          <figure class="wx-try" id="wx-try" hidden><div class="wx-draw"><svg id="wx-svg" viewBox="-110 -80 280 160" role="img" aria-label="A Geneva drive drawn from the library's recorded motion"></svg><button type="button" class="btn small" id="wx-pause">Pause</button></div>
            <div class="wx-ctrl"><label for="wx-slots">Stations <output id="wx-slots-out">${WANT.stations}</output></label><input type="range" id="wx-slots" min="${F.slotsParam.range[0]}" max="${F.slotsParam.range[1]}" step="1" value="${WANT.stations}">
              <dl class="wx-out"><dt>Per step</dt><dd id="wx-step-out"></dd><dt>Still</dt><dd id="wx-still-out"></dd></dl><p class="wx-verdict" id="wx-verdict" aria-live="polite"></p></div>
            <figcaption>Drawn from the recorded motion for each value: <code>simulate_mechanism</code> with <code>trajectory</code>, ${F.sims.length} calls.</figcaption></figure></div></li>
      <li class="wx-step" id="wx-6"><div class="wx-text"><span class="n">6</span><h3>Structured result</h3><p>The agent gets values with units, the checks that passed, the library version and the limits. It doesn't have to read a picture.</p></div>
        <div class="wx-ev"><pre class="wx-json" tabindex="0" aria-label="Extract of the answer for 6 slots"><code>${esc(JSON.stringify(extract, null, 1))}</code></pre>
          <p class="wx-small"><code>passed: ${six.passed}</code> means the mechanism moves correctly. It does not mean the request is met: the agent makes that comparison.</p>
          <details class="wx-full"><summary>Show the full answer</summary><pre><code>${esc(JSON.stringify(full, null, 1))}</code></pre></details></div></li>
      <li class="wx-step" id="wx-7"><div class="wx-text"><span class="n">7</span><h3>What is still unknown</h3><p>The agent has a suitable mechanism and its motion. An engineer still has to design the parts and check that they hold.</p></div>
        <div class="wx-ev"><table class="wx-table"><thead><tr><th scope="col">Requirement</th><th scope="col">Result</th><th scope="col">Type of evidence</th></tr></thead><tbody>
          ${row('Six stations', `Met: ${deg(d6.step)} per step`, 'Computed', 'met')}
          ${row(`Still at least ${WANT.still}% of each turn`, `Met: ${pct(d6.still)}`, 'Computed', 'met')}
          ${row('Locked between moves', 'Expected from how it works', 'Library text, not yet reviewed by a person', 'text')}
          ${row('Gentle start and stop', 'Expected from how it works', 'Library text, not yet reviewed by a person', 'text')}
          ${row('Carries the load, motor size, materials, wear, tolerances', '<strong>Not checked</strong>', 'Not available yet', 'not')}
        </tbody></table></div></li>
    </ol>
    <aside class="wx-err"><h3>What if the agent asks for something impossible?</h3><p>It asks for ${F.error.arguments.params.slots_count} slots. The answer is a structured error, not a guess:</p>
      <pre><code>${esc(call(F.error))}\n→ ${esc(JSON.stringify(F.error.answer.error))}</code></pre></aside>
    <p class="wx-rec">Recorded on ${esc(W.recorded_on)} from Junkyard-library ${esc(lib.version)} at <a href="https://github.com/Junkyard-robotics/Junkyard-library/commit/${esc(lib.commit)}"><code>${esc(lib.commit)}</code></a>, through its MCP server (${esc(W.client.name)} ${esc(W.client.version)}). Catalog <code>${esc(lib.catalog_hash.slice(7, 19))}</code>. <a href="/data/workflow-turntable.json">The recorded calls and answers</a>.</p>`;
}
