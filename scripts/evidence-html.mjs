// more.html#evidence, blocks 1 and 2, written at build time from public/data/evidence.json
// (scripts/bake-evidence.py, run on a full library build). The page shows the file, whatever it says.
import { readFileSync } from 'node:fs';

const FILE = new URL('../public/data/evidence.json', import.meta.url);
export const loadEvidence = () => JSON.parse(readFileSync(FILE, 'utf8'));
const iv = (x) => (x.interval_95 && x.interval_95[0] != null ? ` <small>(${x.interval_95[0]}–${x.interval_95[1]}%)</small>` : '');

export function evidenceHtml() {
  const E = loadEvidence(), R = E.records, S = E.search;
  const row = (name, x, cls = '') => `<tr class="${cls}"><th scope="row">${name}</th>${['first', 'top3', 'top10'].map((k) => `<td>${x[k].percent}%${iv(x[k])}</td>`).join('')}</tr>`;
  const byMatch = Object.entries(S.first_answer_by_match).filter(([, v]) => v.answer_count)
    .map(([k, v]) => `<li><b>${k}</b>: right ${v.first_right_percent}% of the time (${v.answer_count} questions)</li>`).join('');
  const missed = Math.round(100 - S.junkyard.first.percent);
  return `<div class="ev-block" id="ev-records">
          <h4>How good are the ${R.record_count} records?</h4>
          <table class="ev-table"><tbody>
            <tr><th scope="row">Pass all automatic motion checks</th><td>${R.all_checks_passed_count} of ${R.record_count}</td></tr>
            <tr><th scope="row">Compared with a textbook formula</th><td>${R.textbook_formula_count} of ${R.record_count}</td></tr>
            <tr><th scope="row">Complete record <small>text, parameters with ranges, computed values</small></th><td>${R.complete_count} of ${R.record_count}</td></tr>
            <tr><th scope="row">Reviewed by a person</th><td><strong>${R.reviewed_count} of ${R.record_count}</strong></td></tr>
            <tr><th scope="row">Where the information came from</th><td>The public records do not list their sources.</td></tr>
          </tbody></table>
        </div>
        <div class="ev-block" id="ev-search">
          <h4>How good is the search?</h4>
          <p>${S.question_count} needs written from the mechanism names by an author who did not see the search code. They were never used to tune the search. A further ${S.no_answer_count} needs have no answer in the library, to test whether the search admits it.</p>
          <table class="ev-table ev-scores"><thead><tr><th scope="col">Ranking</th><th scope="col">Right first</th><th scope="col">In top 3</th><th scope="col">In top 10</th></tr></thead><tbody>
            ${row('Random choice', S.random)}
            ${row('Keyword search (BM25)', S.keyword)}
            ${row('Junkyard search', S.junkyard, 'ours')}
          </tbody></table>
          <p class="ev-small">In brackets: the range that 95% of repeat measurements would fall in, with ${S.question_count} questions. ${S.no_answer_flagged_weak_percent}% of the needs with no answer got a first result marked <code>weak</code>.</p>
          <p>Finding the right name is the easy part. Junkyard adds structured records and computed motion, so the agent can check a candidate.</p>
          <p>The first result is wrong about ${missed >= 30 && missed <= 36 ? 'one time in three' : `${missed}% of the time`}. Check the top candidates.</p>
          <p class="ev-small">How often the first result was right, by the match label it carried:</p><ul class="ev-match">${byMatch}</ul>
          <p class="ev-small">Computed on ${E.computed_on} by <code>scripts/bake-evidence.py</code> from Junkyard-library ${E.library.version} at <code>${E.library.commit}</code>, with the method written in that file. Questions: <a href="https://github.com/Junkyard-robotics/Junkyard-library/blob/main/benchmarks/need_to_mechanism_held_out.yaml">held-out benchmark</a>.</p>
        </div>`;
}
