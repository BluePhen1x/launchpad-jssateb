// Local retrieval and simulation. Company rows follow the original PDF column order.
const TOTAL = 9,
  CTC = 10;
const topics = ['Top packages', 'Branch insights', 'Eligibility demo', 'Interview prep'];
const reportQuestions = ['CSE offers', 'Compare TCS and Cognizant', 'Average package', 'Branch insights'];
const examples = {
  check:
    'check eligibility|eligible companies|qualify apply|criteria requirements cutoff|minimum cgpa percentage backlogs allowed|sit',
  pay: 'compare offers|salary salaries pay package packages ctc lpa compensation|highest paying|much',
  prep: 'interview prep|preparation prepare skills topics study|coding aptitude rounds questions|selection process',
  drives:
    'explore drives|upcoming drive dates schedule|when visiting coming|list companies hiring recruiters roles jobs|company',
  hello: 'hello hi hey help',
};
const words = (s) => s.toLowerCase().match(/[a-z]+/g) || [];
const samples = Object.entries(examples).flatMap(([intent, text]) =>
  text.split('|').map((s) => [intent, words(s)])
);
const vocab = new Set(samples.flatMap((s) => s[1]));
const weights = new Map(
  [...vocab].map((w) => [
    w,
    Math.log(1 + samples.length / samples.filter(([, doc]) => doc.includes(w)).length) ** 2,
  ])
);

// Nearest-example intent retrieval with binary TF-IDF cosine similarity.
function classify(text) {
  const q = new Set(words(text).filter((w) => vocab.has(w)));
  const norm = (ws) => Math.sqrt([...ws].reduce((n, w) => n + weights.get(w), 0));
  if (!q.size) return 'unknown';
  let best = 0,
    result = 'unknown';
  for (const [intent, doc] of samples) {
    const score = doc.reduce((n, w) => n + (q.has(w) ? weights.get(w) : 0), 0) / (norm(doc) * norm(q));
    if (score > best) {
      best = score;
      result = intent;
    }
  }
  return result;
}

function findCompanies(rows, query) {
  const tokens = new Set(query.split(/[^a-z0-9&]+/));
  return rows.filter(([label]) => {
    const name = label.toLowerCase();
    if (name.startsWith('tcs') && /digital|ninja/.test(query)) {
      return tokens.has('tcs') && name !== 'tcs' && query.includes(name.replace(/tcs|[()]/g, '').trim());
    }
    const first = name.split(/[ (]/)[0];
    return tokens.has(first) || query.includes(name) || (first === 'mercedes-benz' && tokens.has('mercedes'));
  });
}

function insights(text, data) {
  const s = text.toLowerCase();
  const local = { options: reportQuestions };
  if (/contact|email|officer|phone/.test(s))
    return {
      ...local,
      title: 'JSSATEB Training & Placement Cell',
      text: 'placements@jssateb.ac.in\n080-28612565 · Ext. 174 / 700',
    };
  if (
    /upcoming|future|next drive|current|this year|\b20(?!23)\d\d\b|opening|deadline|schedule|tomorrow/.test(s)
  )
    return {
      ...local,
      text: 'I only have the 2023 batch report. For other years or upcoming drives, check with placements@jssateb.ac.in.',
    };
  if (!data) return { text: 'The report didn’t load. Please refresh the page to try again.' };
  const { rows, branches, totals, source } = data;
  const base = { ...local, source };
  const query = s
    .replace(/computer science|\bcs\b/g, 'cse')
    .replace(/information science/g, 'ise')
    .replace(/civil/g, 'cvl')
    .replace(/eie/g, 'e&i');
  const selected = branches.filter((b) =>
    b === 'ME'
      ? /\bME\b/.test(text) || /\bmech(anical)?\b/.test(s)
      : new RegExp(`\\b${b.toLowerCase()}\\b`).test(query)
  );
  const companies = findCompanies(rows, query);
  if (/placement rate|percentage|how many students|unique students/.test(s))
    return {
      ...base,
      text: 'The report counts offers, not unique students. It cannot establish a placement rate.',
    };
  if (
    /branch insights|department|branch[ -]?wise|across branches|by branch/.test(s) ||
    (selected.length > 1 && !companies.length)
  ) {
    const bars = (selected.length ? selected : branches).map((b) => [b, totals[branches.indexOf(b)]]);
    const sum = totals.slice(0, -1).reduce((a, b) => a + b);
    return {
      ...base,
      title: 'Offers by branch',
      bars,
      text: `${totals.at(-1)} offers overall. Select a branch to see its recruiters.`,
      note: `The published branch counts add up to ${sum}, not ${totals.at(-1)}. The report doesn’t explain the difference.`,
    };
  }
  const byPay =
    /highest|package|salary|ctc|lpa|paying|salaries|compare offers|average|mean|median/.test(s) &&
    !/most offers|highest (number of )?offers/.test(s);
  if (
    !companies.length &&
    !selected.length &&
    !byPay &&
    !/offers|placement|recruiter|companies|drives|statistics|stats/.test(s)
  ) {
    return {
      ...local,
      text: 'Try a company such as TCS, a branch such as CSE, or select Gemini for a more detailed question.',
    };
  }
  const branch = selected[0],
    col = branch ? branches.indexOf(branch) + 1 : TOTAL;
  const minimum = Number(s.match(/(\d+(?:\.\d+)?)\s*\+?\s*lpa/)?.[1] || 0);
  const filtered = (companies.length ? companies : rows).filter(
    (r) => r[col] > 0 && (/above|over|more than/.test(s) ? r[CTC] > minimum : r[CTC] >= minimum)
  );
  const sortCol = byPay ? CTC : col;
  filtered.sort((a, b) => b[sortCol] - a[sortCol]);
  const count = filtered.reduce((sum, r) => sum + r[col], 0);
  const context = `${branch || 'All branches'} · ${count} matching offer${count === 1 ? '' : 's'}`;
  if (!count)
    return { ...base, title: 'No matching offers', text: 'Try changing the branch or the salary filter.' };
  if (/average|mean|median/.test(s)) {
    const amounts = filtered.flatMap((r) => Array(r[col]).fill(r[CTC])).sort((a, b) => a - b);
    const median = (amounts[Math.floor((count - 1) / 2)] + amounts[Math.floor(count / 2)]) / 2;
    const mean = amounts.reduce((a, b) => a + b) / count;
    return {
      ...base,
      title: `₹${mean.toFixed(2)} LPA on average`,
      text: `${context}\nMedian: ₹${median.toFixed(2)} LPA`,
      note: 'Calculated by weighting each package by the number of offers. CTC isn’t take-home pay.',
    };
  }
  const limit = Number(s.match(/top (\d+)/)?.[1]) || filtered.length;
  const entries = filtered.slice(0, limit).map((r) => ({ company: r[0], offers: r[col], ctc: r[CTC] }));
  const title = companies.length ? 'Recruiter breakdown' : byPay ? 'Packages by CTC' : 'Offers by recruiter';
  return {
    ...base,
    title,
    text: context,
    entries,
    byPay,
    note: 'Each row is a report entry. A recruiter may list multiple packages.',
  };
}

// Deliberately separate from the college report, which has no eligibility rules.
const drives = [
  {
    name: 'Orbit',
    role: 'Software Engineer',
    min: 8,
    backs: 0,
    branches: ['CSE', 'ISE', 'AIML'],
    pay: 12,
    skills: 'Arrays, trees and system design',
  },
  {
    name: 'Pixel',
    role: 'Frontend Developer',
    min: 7,
    backs: 0,
    branches: ['CSE', 'ISE', 'AIML', 'ECE'],
    pay: 8,
    skills: 'JavaScript, CSS and accessibility',
  },
  {
    name: 'Nova',
    role: 'Data Analyst',
    min: 6.5,
    backs: 1,
    branches: null,
    pay: 6,
    skills: 'SQL, spreadsheets and statistics',
  },
];
const rules = (d) =>
  `${d.min}+ CGPA · ${d.backs ? '1 backlog allowed' : 'No backlogs'} · ${d.branches?.join(', ') || 'All branches'}`;
const branchPattern = /\b(cse|ise|ece|aiml|eee|mech|civil|it|cs|ai&ml)\b/;

function simulate(s, state, named, intent) {
  const p = (state.profile ??= {});
  const sample = { kind: 'simulation', options: topics };
  if (named.length && intent === 'pay')
    return {
      ...sample,
      text: named.map((d) => `${d.name} · ${d.role}\n₹${d.pay} lakh per year (CTC)`).join('\n\n'),
    };
  if (named.length && intent === 'prep')
    return { ...sample, text: named.map((d) => `${d.name} · ${d.role}\n${d.skills}`).join('\n\n') };
  if (named.length) state.target = named;
  const target = state.target || drives;
  const branch = s.match(branchPattern)?.[1];
  const back =
    s.match(/\b(no|zero|one|two|\d+)\s*(?:active )?(?:backlogs?|backs?|arrears?)\b/)?.[1] ??
    s.match(/backlogs?\s*:?\s*(\d+)/)?.[1];
  const num = s
    .replace(/\b\d+\s*(?:active )?(?:backlogs?|backs?|arrears?|lpa)\b|backlogs?\s*:?\s*\d+/g, '')
    .match(/-?\d+(?:\.\d+)?/)?.[0];
  if (state.waitBack && /^\d+$/.test(s)) p.back = +s;
  else if (s.includes('%') || /percentage/.test(s) || (num != null && (+num > 10 || +num < 0))) {
    return {
      ...sample,
      text: 'Please enter CGPA on a 0–10 scale. I can’t convert percentages reliably.',
      options: ['7.5 CGPA'],
    };
  } else if (num != null) p.cgpa = +num;
  if (branch) p.branch = branch === 'cs' ? 'CSE' : branch.replace('&', '').toUpperCase();
  if (back != null) p.back = { no: 0, zero: 0, one: 1, two: 2 }[back] ?? +back;
  state.waitBack = false;
  if (p.cgpa == null)
    return {
      ...sample,
      title: 'What’s your CGPA?',
      text: 'Try a sample profile or enter a CGPA out of 10. These employers and rules are fictional.',
      criteria: target.map((d) => ({ name: d.name, detail: rules(d) })),
      options: ['7.5 CGPA, CSE, 0 backlogs', '8.5 CGPA', '6.5 CGPA'],
    };
  if (!p.branch)
    return {
      ...sample,
      title: 'Which engineering branch?',
      options: ['CSE', 'ISE', 'ECE', 'AIML', 'EEE', 'MECH', 'Civil', 'IT'],
    };
  if (p.back == null) {
    state.waitBack = true;
    return {
      ...sample,
      title: 'How many active backlogs?',
      options: ['0 backlogs', '1 backlog', '2 backlogs'],
    };
  }
  delete state.target;
  const criteria = target.map((d) => {
    const reasons = [];
    if (p.cgpa < d.min) reasons.push(`Needs ${d.min}+ CGPA`);
    if (p.back > d.backs) reasons.push(d.backs ? 'Only 1 backlog allowed' : 'No backlogs allowed');
    if (d.branches && !d.branches.includes(p.branch)) reasons.push(`${p.branch} isn’t listed`);
    return { name: d.name, pass: !reasons.length, detail: reasons.join('; ') || rules(d) };
  });
  const count = criteria.filter((d) => d.pass).length;
  return {
    ...sample,
    criteria,
    title: `Eligible for ${count} of ${target.length} drives`,
    text: `${p.cgpa} CGPA · ${p.branch} · ${p.back} active backlog${p.back === 1 ? '' : 's'}`,
    note: 'Change a detail to check this profile again.',
    options: [p.back ? '0 backlogs' : '1 backlog', p.cgpa >= 8 ? '7 CGPA' : '8.5 CGPA', 'Interview prep'],
  };
}

export function answer(text, state, data) {
  const s = text.toLowerCase();
  const named = drives.filter((d) => words(s).includes(d.name.toLowerCase()));
  const intent = classify(s);
  if (intent === 'hello' && words(s).length === 1)
    return { text: 'Hi! What would you like to explore?', options: topics };
  if (!named.length && intent === 'prep' && !/offers|package|salary/.test(s)) {
    return {
      kind: 'practice',
      title: 'Interview practice plan',
      text: '1. Solve two timed aptitude problems.\n2. Explain a project and one design decision.\n3. Practise a technical question aloud.',
      note: 'For a personalised example, edit the mock interview prompt and send it to Gemini.',
      options: ['Mock interview prompt', 'Branch insights'],
    };
  }
  const continuation =
    state.simulating &&
    (branchPattern.test(s) || /\d/.test(s)) &&
    !/offers|package|20\d\d|salary|companies|highest|lpa|recruiter|compare|placements?/.test(s);
  if (
    !named.length &&
    /\b(eligible|eligibility|cutoff|criteria|qualify|apply)\b/.test(s) &&
    !/demo|cgpa|backlog/.test(s)
  ) {
    return {
      text: 'The college report does not list recruiting criteria. Check the current company notice, or try the fictional simulator.',
      options: ['Eligibility demo', 'Branch insights'],
    };
  }
  state.simulating = !!(named.length || continuation || /cgpa|backlog|eligibility demo|arrears/.test(s));
  return state.simulating ? simulate(s, state, named, intent) : insights(text, data);
}
