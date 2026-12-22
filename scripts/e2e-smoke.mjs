// E2E smoke test + screenshot capture for Tracklane.
// Usage: npm run build && (npm run preview &) && npm run e2e [outDir]
// Env: APP_URL (default local preview), CHROME_PATH. Exits 1 on any FAIL or console error/warning.
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const BASE = process.env.APP_URL ?? 'http://localhost:4173/Clone-Hackathon-2026/app/';
const OUT = process.argv[2] ?? 'public/screens';
mkdirSync(OUT, { recursive: true });

const errors = [];
let failed = 0;
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--font-render-hinting=none'] });
const page = await browser.newPage();
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(`${m.type()}: ${m.text()}`); });
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const check = async (label, fn, ...args) => {
  const ok = await page.evaluate(fn, ...args).catch(() => false);
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`);
};
const press = async (combo) => {
  const keys = combo.split('+');
  for (const k of keys.slice(0, -1)) await page.keyboard.down(k);
  await page.keyboard.press(keys.at(-1));
  for (const k of keys.slice(0, -1).reverse()) await page.keyboard.up(k);
};
const shot = (name) => page.screenshot({ path: `${OUT}/${name}.png` });
const settle = () => wait(450);
const clearFlags = () => page.evaluate(() => document.querySelectorAll('.flag .icon-btn').forEach((b) => b.click()));
const doneCount = () => page.evaluate(() => document.querySelector('[data-column="done"]').querySelectorAll('[data-card]').length);

// ---------- fresh load ----------
await page.goto(BASE + '#/board', { waitUntil: 'networkidle0' });
await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('tracklane:theme', 'light'); });
await page.reload({ waitUntil: 'domcontentloaded' });
await wait(150);
await check('skeleton shown while hydrating', () => !!document.querySelector('[aria-busy="true"]'));
await shot('skeleton');
await wait(700);
await check('board renders 4 columns and 26 cards', () => document.querySelectorAll('[data-column]').length === 4 && document.querySelectorAll('[data-card]').length === 26);
await page.mouse.move(10, 10);
await shot('board');

// ---------- keyboard: focus + transition ----------
const done0 = await doneCount();
await press('j'); await press('j');
await check('J moves keyboard focus', () => !!document.querySelector('.card.is-focused'));
await press('s'); await wait(200);
await check('S opens transition picker', () => !!document.querySelector('.picker'));
await shot('picker');
await press('4'); await settle();
await check('issue moved to Done via digit shortcut', (n) => !document.querySelector('.picker') && document.querySelector('[data-column="done"]').querySelectorAll('[data-card]').length === n + 1, done0);
await press('Control+z'); await wait(250);
await check('Ctrl+Z undoes with a flag', (n) => [...document.querySelectorAll('.flag')].some((f) => f.textContent.includes('Undone')) && document.querySelector('[data-column="done"]').querySelectorAll('[data-card]').length === n, done0);
await clearFlags(); await wait(100);

// ---------- pointer drag & drop ----------
const from = await page.$eval('[data-column="todo"] [data-card]', (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 20, id: el.dataset.card }; });
const to = await page.$eval('[data-column="in_review"] .column__body', (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 30 }; });
await page.mouse.move(from.x, from.y); await page.mouse.down();
for (let i = 1; i <= 12; i++) { await page.mouse.move(from.x + ((to.x - from.x) * i) / 12, from.y + ((to.y - from.y) * i) / 12); await wait(16); }
await wait(120);
await check('drag shows lifted card and placeholder', () => !!document.querySelector('.drag-layer') && !!document.querySelector('.card-placeholder'));
await shot('drag');
await page.mouse.up(); await wait(450);
await check('drop moves card to In Review (top slot)', (id) => document.querySelector('[data-column="in_review"] [data-card]')?.dataset.card === id, from.id);

// ---------- inline create ----------
await clearFlags(); await wait(100);
await page.hover('[data-column="todo"]');
await page.click('[data-column="todo"] .column__create'); await wait(120);
await page.keyboard.type('Add retry button on failed UPI transactions');
await press('Enter'); await press('Escape'); await settle();
await check('inline create adds card to To Do', () => [...document.querySelectorAll('[data-column="todo"] .card__title')].some((t) => t.textContent === 'Add retry button on failed UPI transactions'));

// ---------- create dialog with validation ----------
await page.mouse.move(5, 300);
await press('c'); await wait(250);
await press('Control+Enter'); await wait(80);
await check('empty summary shows inline error', () => !!document.querySelector('#create-summary-err'));
await page.type('#create-summary', 'Show GST breakdown on payment receipt');
await page.type('#create-desc', 'CGST and SGST shown separately, as required by the client finance team.');
await page.click('.link-btn'); // assign to me
await wait(100);
await shot('create');
await press('Control+Enter'); await settle();
await check('created issue appears and success flag shown', () => [...document.querySelectorAll('.card__title')].some((t) => t.textContent === 'Show GST breakdown on payment receipt') && [...document.querySelectorAll('.flag')].some((f) => f.textContent.includes('created')));

// ---------- issue view ----------
await clearFlags(); await wait(100);
await page.click('[data-card="iss_001"]'); await wait(450);
await check('issue view opens with deep link', () => !!document.querySelector('.dialog--issue') && location.hash.includes('issue=SETU-101'));
await press('m'); await wait(120);
await page.keyboard.type('Verified on UAT, balance now shows correctly after node restart.');
await press('Control+Enter'); await wait(250);
await check('M + Ctrl+Enter adds a comment', () => [...document.querySelectorAll('.comment__body')].some((c) => c.textContent.includes('Verified on UAT')));
await page.click('.issue-title'); await wait(100);
await page.keyboard.press('End');
await page.keyboard.type(' (UAT)');
await press('Enter'); await wait(200);
await check('click-to-edit summary saves', () => document.querySelector('.issue-title').textContent.endsWith('(UAT)'));
await page.click('.seg button:nth-child(1)'); await wait(200);
await check('activity shows history entries', () => document.querySelectorAll('.history-item').length > 0);
await page.mouse.move(5, 5);
await shot('issue');
await press('j'); await wait(300);
await check('J moves to next issue inside issue view', () => !location.hash.includes('issue=SETU-101') && location.hash.includes('issue='));
await press('Escape'); await wait(300);
await check('Esc closes issue view', () => !document.querySelector('.dialog--issue'));

// ---------- command palette ----------
await press('Control+k'); await wait(200);
await page.keyboard.type('node');
await check('palette finds issues', () => document.querySelectorAll('.picker__item').length > 0);
await shot('palette');
await press('Escape'); await wait(150);

// ---------- list view ----------
await clearFlags();
await press('g'); await press('l'); await wait(450);
await check('G L goes to list view', () => !!document.querySelector('.issue-table') && location.hash.startsWith('#/list'));
await page.click('.th-btn'); await wait(150); // sort by key asc
await check('column sort toggles aria-sort', () => !!document.querySelector('th[aria-sort]'));
await press('x'); await press('j'); await press('x'); await wait(100);
await page.click('.issue-table tbody tr:nth-child(2) .cb'); await wait(100);
await check('bulk bar appears for selection', () => !!document.querySelector('.bulkbar'));
await page.mouse.move(5, 5);
await shot('list');
await press('Escape');

// ---------- filters ----------
await page.click('.avatar-filter__btn'); await wait(200);
await check('avatar filter narrows the list', () => document.querySelectorAll('.issue-table tbody tr').length < 28 && document.querySelectorAll('.issue-table tbody tr').length > 0);
await page.click('.btn--link'); await wait(120);
await press('/'); await page.keyboard.type('nothing matches this'); await wait(600);
if (process.env.DEBUG) { console.log(await page.evaluate(() => ({ active: document.activeElement?.tagName + '.' + document.activeElement?.className, q: document.querySelector('.filterbar__search input')?.value, hash: location.hash, overlay: !!document.querySelector('.picker, [role=dialog]') }))); await shot('debug'); }
await check('filtered empty state (and / focuses search without dropping keys)', () => document.querySelector('.empty h2')?.textContent.includes('No issues match') && document.querySelector('.filterbar__search input').value === 'nothing matches this');
await shot('empty');
await page.click('.empty .btn'); await wait(150);

// ---------- summary ----------
await page.evaluate(() => document.activeElement?.blur()); await press('g'); await press('s'); await wait(1100);
await check('G S opens summary dashboard', () => !!document.querySelector('.donut') && document.querySelectorAll('.stat').length === 4);
await shot('summary');

// ---------- help ----------
await press('?'); await wait(250);
await check('? opens shortcut sheet', () => !!document.querySelector('.dialog--help'));
await shot('help');
await press('Escape'); await wait(200);

// ---------- persistence + sync ----------
await wait(400);
await page.goto(BASE + '#/board'); await page.reload({ waitUntil: 'networkidle0' }); await wait(800);
await check('created issues persist after reload', () => [...document.querySelectorAll('.card__title')].some((t) => t.textContent === 'Show GST breakdown on payment receipt'));
const p2 = await browser.newPage();
await p2.goto(BASE + '#/board', { waitUntil: 'networkidle0' }); await wait(800);
await page.bringToFront();
await page.click('[data-card="iss_002"]'); await wait(400);
await press('i'); await wait(100); await press('p'); await wait(150); await press('1'); await wait(700);
const synced = await p2.evaluate(() => JSON.parse(localStorage.getItem('tracklane:workspace')).data.issues.iss_002.priority === 1);
if (!synced) failed++;
console.log(`${synced ? 'PASS' : 'FAIL'} second tab sees the change`);
await p2.close();
await press('Escape'); await wait(250);

// ---------- dark theme + corrupt storage ----------
await page.evaluate(() => { localStorage.setItem('tracklane:theme', 'dark'); localStorage.setItem('tracklane:workspace', '{broken'); });
await page.reload({ waitUntil: 'networkidle0' }); await wait(900);
await check('corrupt storage recovered with a warning flag', () => [...document.querySelectorAll('.flag')].some((f) => f.textContent.includes('restored')));
await clearFlags(); await wait(400); await shot('dark-board');
await page.goto(BASE + '#/board?issue=SETU-102'); await wait(600);
await page.mouse.move(5, 5);
await shot('dark-issue');
await press('Escape'); await wait(200);

// ---------- mobile ----------
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('tracklane:theme', 'light'); });
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
await page.goto(BASE + '#/board', { waitUntil: 'networkidle0' }); await page.reload({ waitUntil: 'networkidle0' }); await wait(900);
await check('no horizontal page overflow at 390px', () => document.documentElement.scrollWidth <= 390);
await shot('mobile-board');
await page.goto(BASE + '#/list'); await wait(600);
await shot('mobile-list');
await page.goto(BASE + '#/board?issue=SETU-101'); await wait(600);
await shot('mobile-issue');
await page.goto(BASE + '#/summary'); await wait(1100);
await shot('mobile-summary');
await page.click('.topnav__menu'); await wait(400);
await shot('mobile-nav');

console.log('\nConsole errors/warnings:', errors.length ? errors : 'none');
await browser.close();
process.exit(failed || errors.length ? 1 : 0);
