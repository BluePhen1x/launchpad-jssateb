import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { answer } from './public/assistant.mjs';
const data = JSON.parse(readFileSync(new URL('./public/report.json', import.meta.url)));
const cases = [
  ['Which companies am I eligible for?', 'does not list recruiting criteria'],
  ['Eligibility demo', 'What’s your CGPA'],
  ['7.5 CGPA, CSE, 0 backlogs', '2 of 3'],
  ['What if I have one active backlog?', '1 of 3'],
  ['8 CGPA, CSE, 0 backlogs', '3 of 3'],
  ['Change to ECE', '2 of 3'],
  ['6.5 CGPA, MECH, 1 backlog', '1 of 3'],
  ['2 backlogs', '0 of 3'],
  ['11 CGPA', '0–10'],
  ['Upcoming drives in 2027?', 'only have the 2023'],
  ['What is the salary at Orbit?', '₹12 lakh'],
  ['How should I prepare for Nova?', 'SQL'],
  ['Tell me the weather', 'Try a company'],
  ['Branch insights', '653, not 642'],
  ['CSE offers', '220 matching offers'],
  ['Compare TCS and Cognizant', '143 matching offers'],
  ['Average package', '₹4.92 LPA'],
  ['How many students were placed?', 'not unique students'],
  ['TCS Digital', '7 matching offers'],
];
const state = {};
for (const [q, expected] of cases) {
  const result = answer(q, state, data);
  const reply = [result.title, result.text, result.note].join('\n');
  assert(reply.includes(expected), `${q}: ${reply}`);
}
const get = (q) => answer(q, {}, data);
assert.deepEqual(get('What was the highest CTC in 2023?').entries[0], {
  company: 'Juspay',
  offers: 1,
  ctc: 21,
});
assert.deepEqual(get('Highest package for CSE').entries[0], { company: 'Kickdrum', offers: 4, ctc: 14.87 });
assert.deepEqual(
  get('Compare offers by branch').bars.map(([, n]) => n),
  [220, 170, 118, 26, 61, 13, 2, 43]
);
assert.equal(get('Which companies made offers to CSE?').entries[0].company, 'Cognizant');
assert.equal(
  get('Which companies offered above 8 LPA for CSE?').entries.some((r) => r.ctc <= 8),
  false
);
assert.equal(get('Compare TCS and Cognizant').entries.length, 4);
assert.equal(
  get('Top packages').entries.reduce((n, r) => n + r.offers, 0),
  642
);
const simulation = {};
for (const q of ['Eligibility demo', '8.5', 'CSE']) answer(q, simulation, data);
assert.equal(answer('0', simulation, data).criteria.filter((d) => d.pass).length, 3);
assert.equal(answer('1 backlog', simulation, data).criteria.filter((d) => d.pass).length, 1);
assert.equal(answer('CSE offers', simulation, data).source, data.source);
console.log('Passed placement, report and multi-turn eligibility checks.');
