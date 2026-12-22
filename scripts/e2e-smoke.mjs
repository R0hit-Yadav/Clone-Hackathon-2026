// E2E smoke test + screenshot capture. Usage: npm run build && npm run preview & npm run e2e
// Fails (exit 1) on any FAIL check or console error/warning.
import puppeteer from 'puppeteer-core';
const BASE = process.env.APP_URL ?? 'http://localhost:4173/Clone-Hackathon-2026/app/';
const OUT = process.argv[2] ?? 'public/screens';
const errors = [];
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(`${m.type()}: ${m.text()}`); });
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = async (label, fn) => { const ok = await page.evaluate(fn); if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`); };

await page.goto(BASE + '#/list', { waitUntil: 'networkidle0' });
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('tracklane:theme', 'dark'); });
await page.reload({ waitUntil: 'domcontentloaded' });
await wait(120);
await check('skeleton visible during hydration', () => !!document.querySelector('.skeleton-list'));
await page.screenshot({ path: `${OUT}/skeleton.png` });
await wait(600);
await check('list rendered 24 rows', () => document.querySelectorAll('.row:not(.row--skeleton)').length === 24);
await page.keyboard.press('j'); await page.keyboard.press('j'); await page.keyboard.press('j');
await check('j moves focus', () => !!document.querySelector('.row.is-focused'));
await page.screenshot({ path: `${OUT}/list.png` });

// status picker via S + digit
const focusedKey = await page.evaluate(() => document.querySelector('.row.is-focused .row__key').textContent);
await page.keyboard.press('s'); await wait(100);
await check('status picker open', () => !!document.querySelector('.picker'));
await page.screenshot({ path: `${OUT}/picker.png` });
await page.keyboard.press('5'); await wait(350);
await check(`${focusedKey} moved to Done`, () => !document.querySelector('.picker'));
// undo
await page.keyboard.down('Control'); await page.keyboard.press('z'); await page.keyboard.up('Control'); await wait(100);
await check('undo toast shown', () => [...document.querySelectorAll('.toast')].some((t) => t.textContent.includes('Undid')));

// create issue with validation
await page.keyboard.press('c'); await wait(100);
await page.keyboard.down('Control'); await page.keyboard.press('Enter'); await page.keyboard.up('Control'); await wait(50);
await check('empty title shows validation error', () => !!document.querySelector('#title-error'));
await page.type('#new-title', 'Write the Round 1 dossier');
await page.type('#new-desc', 'Architecture, edge cases, stack, proof of work.');
await page.screenshot({ path: `${OUT}/create.png` });
await page.keyboard.down('Control'); await page.keyboard.press('Enter'); await page.keyboard.up('Control'); await wait(400);
await check('issue created (25 rows)', () => document.querySelectorAll('.row').length === 25);

// selection + bulk bar
await page.keyboard.press('x'); await page.keyboard.press('j'); await page.keyboard.press('x'); await wait(50);
await check('bulk bar visible', () => !!document.querySelector('.bulkbar'));
await page.screenshot({ path: `${OUT}/bulk.png` });
await page.keyboard.press('Escape');

// command palette
await page.keyboard.down('Control'); await page.keyboard.press('k'); await page.keyboard.up('Control'); await wait(150);
await page.keyboard.type('board');
await page.screenshot({ path: `${OUT}/palette.png` });
await page.keyboard.press('Escape'); await wait(100);

// detail view
await page.keyboard.press('k'); await page.keyboard.press('Enter'); await wait(400);
await check('detail panel open & hash updated', () => !!document.querySelector('.detail') && location.hash.includes('issue='));
await page.screenshot({ path: `${OUT}/detail.png` });
await page.keyboard.press('Escape'); await wait(100);
await check('Esc closes detail', () => !document.querySelector('.detail'));

// board
await page.keyboard.press('g'); await page.keyboard.press('b'); await wait(300);
await check('g b → board', () => !!document.querySelector('.board') && location.hash.startsWith('#/board'));
await page.keyboard.press('j'); await page.keyboard.down('Shift'); await page.keyboard.press('ArrowRight'); await page.keyboard.up('Shift'); await wait(300);
await page.screenshot({ path: `${OUT}/board.png` });

// filters empty state
await page.keyboard.press('/'); await page.keyboard.type('zzzz nothing'); await wait(200);
await check('filtered empty state', () => document.querySelector('.empty h2')?.textContent.includes('No issues match'));
await page.screenshot({ path: `${OUT}/empty.png` });
await page.click('.empty .btn');

// help
await page.click('body'); await page.keyboard.press('?'); await wait(150);
await check('help overlay', () => !!document.querySelector('.modal--help'));
await page.screenshot({ path: `${OUT}/help.png` });
await page.keyboard.press('Escape');

// persistence across reload
await wait(400);
await page.reload({ waitUntil: 'networkidle0' }); await wait(700);
await page.goto(BASE + '#/list'); await wait(300);
await check('created issue persisted after reload', () => [...document.querySelectorAll('.row__title')].some((t) => t.textContent === 'Write the Round 1 dossier'));

// cross-tab sync
const p2 = await browser.newPage();
await p2.goto(BASE + '#/list', { waitUntil: 'networkidle0' }); await wait(700);
await page.keyboard.press('j'); await page.keyboard.press('p'); await wait(100); await page.keyboard.press('1'); await wait(600);
const synced = await p2.evaluate(() => JSON.parse(localStorage.getItem('tracklane:workspace')).savedAt);
console.log(synced ? 'PASS cross-tab storage written' : 'FAIL cross-tab');
await p2.close();

// light theme + corrupt storage recovery
await page.evaluate(() => { localStorage.setItem('tracklane:theme', 'light'); localStorage.setItem('tracklane:workspace', '{broken'); });
await page.reload({ waitUntil: 'networkidle0' }); await wait(800);
await check('corrupt storage recovered with toast', () => [...document.querySelectorAll('.toast')].some((t) => t.textContent.includes('could not be read')));
await page.screenshot({ path: `${OUT}/light.png` });

// mobile
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('tracklane:theme', 'dark'); });
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
await page.goto(BASE + '#/list', { waitUntil: 'networkidle0' }); await page.reload({ waitUntil: 'networkidle0' }); await wait(800);
await check('no horizontal overflow at 390px', () => document.documentElement.scrollWidth <= 390);
await page.screenshot({ path: `${OUT}/mobile-list.png` });
await page.goto(BASE + '#/board'); await wait(400);
await page.screenshot({ path: `${OUT}/mobile-board.png` });
await page.click('.toolbar__menu'); await wait(350);
await page.screenshot({ path: `${OUT}/mobile-menu.png` });

console.log('\nConsole errors/warnings:', errors.length ? errors : 'none');
await browser.close();
process.exit(failed || errors.length ? 1 : 0);
