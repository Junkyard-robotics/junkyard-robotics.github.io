// Writes the worked example into public/llms.txt from public/data/workflow-turntable.json.
// Run after scripts/record-workflow.py: node scripts/llms-worked-example.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const root = process.argv[2] || new URL("..", import.meta.url).pathname.replace(/\/$/, "");
const { loadWorkflow, facts, WANT } = await import(`${root}/scripts/workflow-html.mjs`);
const W = loadWorkflow(); const F = facts(W);
const n = (v) => `${+v.toFixed(1)}`;
const s4 = F.bySlots[4], s6 = F.bySlots[6];
const lines = [
  '## Worked example: index a turntable through six stations',
  '',
  `Recorded on ${W.recorded_on} through the library's MCP server (Junkyard-library ${W.library.version} at ${W.library.commit}, ${W.client.name} ${W.client.version}). The calls and answers are in [workflow-turntable.json](https://junkyard-robotics.github.io/data/workflow-turntable.json).`,
  '',
  `1. Requirement: index a turntable through ${WANT.stations} stations. The motor turns continuously. The table must start and stop gently, stay locked between moves, and stand still for at least ${WANT.still}% of each motor turn.`,
  `2. Search: \`search_mechanisms(query="${F.search.arguments.query}", limit=${F.search.arguments.limit})\`.`,
  `3. Candidates: ${F.results.map((r, i) => `${i + 1}. ${r.canonical_name} (${r.match}, ${r.match_percent}%)`).join('; ')}. \`match\` says how much of the request the record's words account for; it is not a measure of quality.`,
  `4. Inspect and choose: the record of ${F.first.canonical_name} lists the Geneva drive as an alternative, "${F.alt.prefer_when}" The Geneva drive's \`slots_count\` has range ${F.slotsParam.range[0]} to ${F.slotsParam.range[1]}, default ${F.slotsParam.default}.`,
  `5. Compute: \`simulate_mechanism(id="${F.geneva.id}", params={"slots_count": 4})\` gives ${n(s4.step)}° per step, ${s4.slots} stations, still ${s4.still.toFixed(1)}% of each turn: wrong number of stations. With 6 slots: ${n(s6.step)}° per step, ${s6.slots} stations, still ${s6.still.toFixed(1)}% of each turn. Still time = 1 − \`motion_fraction\`. Over 3 to 8 slots the step is ${Object.values(F.bySlots).map((b) => n(b.step) + '°').join(', ')}; only 6 slots meets the request.`,
  '6. Structured result: the answer carries values with units, the gates, the library version and the disclaimer. `passed: true` means the mechanism moves correctly, not that the request is met: the agent makes that comparison.',
  '7. What is still unknown: six stations and the still time are computed. Locked between moves and gentle start and stop are expected from how the mechanism works (library text, not yet reviewed by a person). Load, motor size, materials, wear and tolerances are not checked.',
  '',
  `Out of range: \`simulate_mechanism(id="${F.geneva.id}", params={"slots_count": 9})\` returns the error \`${F.error.answer.error.code}\`: "${F.error.answer.error.message}".`,
  '',
];
const p = `${root}/public/llms.txt`;
let t = readFileSync(p, 'utf8');
const at = t.indexOf('## Use the mechanism library from an agent');
const old = t.indexOf('## Worked example');
if (old >= 0) t = t.slice(0, old) + t.slice(at);
t = t.replace('## Use the mechanism library from an agent', lines.join('\n') + '\n## Use the mechanism library from an agent');
writeFileSync(p, t);
console.log(lines.join('\n'));
