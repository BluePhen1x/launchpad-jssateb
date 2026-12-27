const paths = {
  history: 'M3 5v6h6 M3 11a9 9 0 1 1 1.7 6.4 M12 7v5l3.4 2.2',
  plus: 'M5 12h14 M12 5v14',
  up: 'M12 20V4 M5 11l7-7 7 7',
  book: 'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
  gemini: 'M12 1C11 8 8 11 1 12c7 1 10 4 11 11 1-7 4-10 11-11-7-1-10-4-11-11Z',
  out: 'M5 19 19 5M6.5 5H19v12.5',
  right: 'M4 12h16m-6-6 6 6-6 6',
  close: 'm6 6 12 12M6 18 18 6',
  shuffle:
    'M3 6h2.5c4 0 9 12 13 12H22m-3-3 3 3-3 3M3 18h2.5c1.8 0 3.4-2 4.1-3M14 9c1-1.5 2.6-3 4.5-3H22m-3-3 3 3-3 3',
  university: 'm2 9 10-6 10 6ZM5 12v6m5-6v6m4-6v6m5-6v6M2 21h20',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  chat: 'M4 3.5h16q1.5 0 1.5 2v11q0 2-1.5 2H9L3 22V5.5q0-2 1-2Z',
  file: 'M13 2H5v20h14V8ZM13 2v6h6M9 12h6m-6 4h4',
  check: 'm4 12 5 5L20 6',
  copy: 'M9 8h12v13H9ZM15 5V2H3v13h3',
  down: 'm5 9 7 7 7-7',
};

export function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="${name === 'gemini' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${name === 'gemini' ? 1 : 1.75}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}

// Small two-ink illustrations for the topic cards.
const drawings = {
  chart: `<path d="M5 41V29l9-1v13M20 41V21l9-1v21" fill="#d7e5ff"/><path fill="#ff875b" d="M35 41V11l9-1v31"/><path d="M2 42h45M4 23 15 13l7 2L36 3M28 3h8l-1 7M9 32l-3 3m4 1-4 4m18-16-3 3m4 1-4 4m4 1-4 4m19-22-4 4m4 2-4 4m4 2-4 4m4 2-4 4"/>`,
  pie: `<path d="M22 6a18.5 18.5 0 1 0 18.5 18.5H22Z" fill="#d7e5ff"/><path d="M22 24.5 9 38a18.5 18.5 0 0 0 31.5-13.5Z" fill="#fffdf7"/><path fill="#ff875b" d="M27 2v17.5h17.5A18 18 0 0 0 27 2Z"/><path d="M17 11 9 19m8-3L7 26m10-5L8 30m6-.5 4-4M31 9l4-3m-4 8 7-6m-2 7 5-4M24 29l13 .1m-17 4h15m-17 4h12" stroke-width="1.35"/>`,
  list: `<g transform="rotate(-9 24 24)"><path fill="#cfdeff" d="M9 7h28q2 0 2 2v33q0 2-2 2H9q-2 0-2-2V9q0-2 2-2Z"/><path fill="#fffdf7" d="M11 11h24v29H11Z"/><path d="M17 5h3a3 3 0 0 1 6 0h3v7H17Z" fill="#ff875b"/><path d="M15 19h13m-13 5h10m-10 5h5"/></g><circle cx="35" cy="33" r="10.3" fill="#ff875b"/><path d="m30 33 3.5 3.5 6.5-7"/>`,
  chat: `<path d="M13 25q0-12 16-12t16 12q0 7-5 10l2 8-10-5q-19 1-19-13Z" fill="#ff875b"/><path d="M2 18Q2 5 20 5q17 0 17 13T19 31L7 37l2-8Q2 25 2 18Z" fill="#d7e5ff"/><path d="M10 15h18m-18 6h12m15 6-8 8m6 0 6-6"/>`,
  bag: `<g transform="rotate(-6 24 24)"><path d="M15 11V6h18v5m-13 0V9h8v2"/><rect x="4" y="12" width="40" height="29" rx="4" fill="#c8dcff"/><path d="M4 17q0-5 4-5h32q4 0 4 5v6Q24 30 4 23Z" fill="#fffdf7"/><rect x="20" y="22" width="8" height="9" rx="1" fill="#ff875b"/><path d="M7 31l4-4m-4 9 7-7m-4 9 6-6"/></g>`,
  medal: `<path d="m14 24-6 18 8-3 5 6 4-17m-2 0 5 17 5-6 8 3-7-18" fill="#acc7ff"/><circle cx="24" cy="17" r="15" fill="#ff875b"/><path d="m24 7 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="#fffdf7"/>`,
};
export function drawing(name) {
  return `<svg class="drawing" viewBox="0 0 48 48" fill="none" stroke="#173672" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${drawings[name]}</svg>`;
}
