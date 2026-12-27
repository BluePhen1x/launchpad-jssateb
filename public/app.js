import { answer } from './assistant.mjs';
import { drawing, icon } from './icons.js';

const $ = (id) => document.getElementById(id);
const input = $('query');
const chat = $('chat');
const home = $('main');
let current;
let sessions = [];
let report;
let useGemini = false;
let deck = 0;

const ready = fetch('/report.json')
  .then((r) => r.json())
  .then((data) => {
    report = data;
    $('pdf').href = data.source;
  })
  .catch(() => showNotice('The report couldn’t load. Refresh to try again.'));

function add(parent, tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text != null) node.textContent = text;
  parent.append(node);
  return node;
}

function button(parent, className, text, fn) {
  const node = add(parent, 'button', className, text);
  node.type = 'button';
  node.onclick = fn;
  return node;
}

for (const i of document.querySelectorAll('[data-icon]')) i.innerHTML = icon(i.dataset.icon);

const starters = [
  [
    ['chart', 'Top packages', 'Rank offers by CTC', 'What were the highest packages?'],
    ['pie', 'Branch insights', 'Compare offer counts', 'Compare offers by branch'],
    ['list', 'Eligibility demo', 'Try a sample profile', 'Eligibility demo'],
    ['chat', 'Interview prep', 'Try a mock interview', 'Interview prep'],
  ],
  [
    ['bag', 'Top recruiters', 'Rank by offer count', 'Which recruiters made the most offers?'],
    ['medal', 'TCS vs Cognizant', 'Compare companies', 'Compare TCS and Cognizant'],
    ['chart', 'Average package', 'Find mean and median', 'What was the average package?'],
    ['pie', 'CSE offers', 'Explore CSE recruiters', 'Which companies made offers to CSE?'],
  ],
];

function renderStarters() {
  $('suggestions').replaceChildren();
  for (const [illustration, title, caption, question] of starters[deck]) {
    const card = button($('suggestions'), 'topic', '', () => send(question, false));
    card.innerHTML = drawing(illustration) + icon('out');
    add(card, 'strong', '', title);
    add(card, 'small', '', caption);
  }
}
$('shuffle').onclick = () => {
  deck = (deck + 1) % starters.length;
  renderStarters();
  $('status').textContent = 'Quick starts updated';
};
renderStarters();

function showNotice(message) {
  $('notice').hidden = !message;
  $('notice').textContent = message;
}

function resize() {
  input.style.height = 'auto';
  input.style.height = `${input.scrollHeight}px`;
}
// iOS Safari resizes the visual viewport, not the layout viewport, for the keyboard.
const viewport = window.visualViewport;
viewport?.addEventListener('resize', () => {
  if (viewport.scale !== 1) return;
  const atEnd = chat.scrollHeight - chat.clientHeight - chat.scrollTop < 10;
  home.style.setProperty('--screen', `${viewport.height}px`);
  if (current && atEnd) chat.scrollTop = chat.scrollHeight;
});
function mode(gemini) {
  useGemini = gemini;
  placeholder();
  $('ai').setAttribute('aria-pressed', String(gemini));
  $('local').setAttribute('aria-pressed', String(!gemini));
  showNotice(gemini ? 'Your next message goes to Google Gemini. Leave out personal details.' : '');
  resize();
}
const narrow = window.matchMedia('(max-width: 380px)');
function placeholder() {
  if (useGemini) input.placeholder = 'Ask Gemini about placements…';
  else
    input.placeholder = narrow.matches
      ? 'Ask about offers or companies…'
      : 'Ask about companies, packages, branches…';
}
placeholder();
narrow.addEventListener('change', placeholder);
$('ai').onclick = () => {
  mode(true);
  input.focus();
};
$('local').onclick = () => {
  mode(false);
  input.focus();
};
input.oninput = resize;
input.onkeydown = (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    $('composer').requestSubmit();
  }
};
$('composer').onsubmit = (e) => {
  e.preventDefault();
  const question = input.value.trim();
  if (!question) return input.focus();
  if (current?.pending) return;
  input.value = '';
  input.blur();
  send(question, useGemini);
};

function showPrompt(label) {
  if (label !== 'Mock interview prompt') return send(label, false);
  input.value =
    'Give me a mock interview question for a software engineering internship and an example answer.';
  mode(true);
  input.focus();
}

function renderTable(parent, result) {
  const { entries, byPay } = result;
  const table = add(parent, 'table', 'results');
  const head = table.createTHead().insertRow();
  for (const name of ['Company', 'Offers', 'CTC (LPA)']) add(head, 'th', '', name).scope = 'col';
  const tbody = table.createTBody();
  function rows(expanded) {
    tbody.replaceChildren();
    for (const r of entries.slice(0, expanded ? entries.length : 5)) {
      const tr = tbody.insertRow();
      add(tr, 'td', '', r.company);
      add(tr, 'td', byPay ? '' : 'emphasis', r.offers);
      add(tr, 'td', byPay ? 'emphasis' : '', '₹' + r.ctc);
    }
  }
  rows(false);
  if (entries.length <= 5) return;
  const toggle = button(parent, 'expand', `Show all ${entries.length} entries`, () => {
    const expand = toggle.getAttribute('aria-expanded') !== 'true';
    rows(expand);
    toggle.setAttribute('aria-expanded', String(expand));
    toggle.textContent = expand ? 'Show fewer' : `Show all ${entries.length} entries`;
    if (!expand) table.scrollIntoView({ block: 'nearest' });
  });
  toggle.setAttribute('aria-expanded', 'false');
}

function renderChart(parent, bars) {
  const chart = add(parent, 'div', 'chart');
  const max = Math.max(...bars.map(([, n]) => n));
  for (const [name, value] of bars) {
    const row = button(chart, 'bar', name, () => send(`${name} offers`, false));
    row.setAttribute('aria-label', `${name}, ${value} offers. Show recruiters`);
    const track = add(row, 'span', 'track');
    add(track, 'span', 'fill').style.width = `${(value / max) * 100}%`;
    add(row, 'b', '', value);
    row.insertAdjacentHTML('beforeend', icon('out'));
  }
}

const sourceLabels = {
  simulation: 'Fictional simulation',
  practice: 'Practice',
  ai: 'Gemini',
  report: '2023 report',
};

function renderReply(parent, result) {
  parent.replaceChildren();
  const header = add(parent, 'div', 'signature');
  header.innerHTML = '<img src="/plane.svg" alt="" width="24" height="22">Launchpad';
  add(header, 'span', 'type', sourceLabels[result.kind || 'report']);
  if (result.pending) {
    add(parent, 'div', 'waiting', result.kind === 'ai' ? 'Asking Gemini' : 'Checking report');
    return;
  }
  if (result.title) add(parent, 'h2', '', result.title);
  if (result.text) add(parent, 'p', 'answer', result.text);
  if (result.bars) renderChart(parent, result.bars);
  if (result.entries) renderTable(parent, result);
  if (result.criteria) {
    const list = add(parent, 'div', 'criteria');
    for (const { name, detail, pass } of result.criteria) {
      const row = add(list, 'div', 'rule');
      const label = add(row, 'strong', '', name);
      if (pass != null) {
        label.insertAdjacentHTML('afterbegin', icon(pass ? 'check' : 'close'));
        label.className = pass ? 'eligible' : 'ineligible';
        label.setAttribute('aria-label', name + (pass ? ' eligible' : ' ineligible'));
      }
      add(row, 'span', '', detail);
    }
  }
  if (result.note) add(parent, 'p', 'note', result.note);
  if (result.source) {
    const link = add(parent, 'a', 'source');
    link.href = result.source;
    link.rel = 'noopener';
    link.target = '_blank';
    link.innerHTML = icon('file') + 'JSSATEB report' + icon('out');
  }
  if (navigator.clipboard?.writeText) {
    const copy = button(header, 'copy', '', async () => {
      try {
        const lines = [
          result.title,
          result.text,
          ...(result.entries || []).map((r) => `${r.company} · ${r.offers} offers · ₹${r.ctc} LPA`),
          ...(result.bars || []).map(([b, n]) => `${b}: ${n}`),
          ...(result.criteria || []).map((r) => `${r.name}: ${r.detail}`),
          result.note,
          result.source,
        ];
        await navigator.clipboard.writeText(lines.filter(Boolean).join('\n'));
        copy.innerHTML = icon('check');
        $('status').textContent = 'Answer copied';
        setTimeout(() => (copy.innerHTML = icon('copy')), 1600);
      } catch {
        showNotice('Select the answer text to copy it manually.');
      }
    });
    copy.innerHTML = icon('copy');
    copy.setAttribute('aria-label', 'Copy answer');
  }
}

function appendTurn(turn) {
  const article = add(chat, 'article', 'turn');
  add(article, 'div', 'question', turn.question);
  renderReply(add(article, 'div', 'reply'), turn.result);
  return article;
}

function showOptions(turn) {
  if (!turn?.result.options) return;
  const group = add(chat, 'div', 'options');
  for (const label of turn.result.options) {
    const option = button(group, '', label, () => showPrompt(label));
    option.insertAdjacentHTML('beforeend', icon('out'));
  }
}

function openSession(session) {
  current = session;
  chat.replaceChildren();
  input.value = '';
  home.className = session ? 'conversation' : 'home';
  chat.hidden = !session;
  $('send').disabled = !!session?.pending;
  mode(false);
  if (session) {
    session.turns.forEach(appendTurn);
    showOptions(session.turns.at(-1));
    chat.lastElementChild?.scrollIntoView({ block: 'end' });
  } else window.scrollTo(0, 0);
}

async function gemini(question) {
  const result = { kind: 'ai', options: ['Top packages', 'Branch insights', 'Interview prep'] };
  try {
    const response = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
    });
    if (!response.headers.get('content-type')?.includes('text/plain')) throw new Error('No text response');
    result.text = await response.text();
    if (response.ok) {
      result.source = report?.source;
      result.note = 'AI-generated. Check any placement figures against the report.';
    }
  } catch {
    result.text = 'I couldn’t reach Gemini. You can still ask questions about the local report.';
  }
  return result;
}

async function send(question, ai) {
  if (current?.pending) return;
  if (!current) {
    const session = { turns: [], state: {} };
    sessions.unshift(session);
    openSession(session);
  }
  const session = current;
  session.pending = true;
  $('send').disabled = true;
  mode(false);
  const turn = { question, result: { kind: ai ? 'ai' : 'report', pending: true } };
  session.turns.push(turn);
  chat.querySelector('.options')?.remove();
  const article = appendTurn(turn);
  article.scrollIntoView({ block: 'start' });
  await ready;
  turn.result = ai ? await gemini(question) : answer(question, session.state, report);
  session.pending = false;
  if (session !== current) return;
  $('send').disabled = false;
  const latest = chat.lastElementChild;
  renderReply(latest.querySelector('.reply'), turn.result);
  showOptions(turn);
  $('status').textContent = [turn.result.title, turn.result.text].join(' ');
  latest.scrollIntoView({ block: 'start' });
}

for (const item of document.querySelectorAll('[data-home]')) item.onclick = () => openSession(null);
for (const item of document.querySelectorAll('[data-close]'))
  item.onclick = () => item.closest('dialog').close();
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.onclick = (e) => {
    const rect = dialog.getBoundingClientRect();
    if (
      e.target === dialog &&
      (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
    )
      dialog.close();
  };
}
$('about').onclick = () => $('dataBox').showModal();
$('history').onclick = () => {
  const list = $('sessions');
  list.replaceChildren();
  if (!sessions.length) add(list, 'p', 'empty', 'No chats yet. Start with a placement question.');
  sessions.forEach((session) => {
    const item = button(list, 'session', '', () => {
      $('historyBox').close();
      openSession(session);
    });
    item.innerHTML = icon('chat');
    add(item, 'span', '', session.turns[0].question);
    item.insertAdjacentHTML('beforeend', icon('right'));
  });
  $('clear').hidden = !sessions.length;
  $('historyBox').showModal();
};
$('clear').onclick = () => {
  sessions = [];
  $('historyBox').close();
  openSession(null);
};
