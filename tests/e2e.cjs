// Browser test on desktop and phone sizes. Usage: node tests/e2e.cjs [baseUrl]   (SHOTS=dir saves screenshots)
const path = require('path'), fs = require('fs'), http = require('http');
const puppeteer = require('puppeteer-core');
const ROOT = path.join(__dirname, '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
function serve() {
  return new Promise((resolve) => {
    const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
    const s = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
      const f = path.join(ROOT, path.normalize(p));
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
    }).listen(0, '127.0.0.1', () => resolve({ base: `http://127.0.0.1:${s.address().port}/`, close: () => s.close() }));
  });
}

(async () => {
  const srv = process.argv[2] ? { base: process.argv[2], close() {} } : await serve();
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'] });
  const shot = async (p, name) => { if (process.env.SHOTS) { fs.mkdirSync(process.env.SHOTS, { recursive: true }); await p.screenshot({ path: path.join(process.env.SHOTS, name + '.png') }); } };
  for (const [mode, w, h, mobile] of [['desktop', 1280, 800, false], ['phone', 390, 844, true]]) {
    const ctx = await browser.createBrowserContext();
    const p = await ctx.newPage();
    const errs = [], outside = [];
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    p.on('request', (r) => { if (!r.url().startsWith(srv.base) && !/^(data|blob):/.test(r.url())) outside.push(r.url()); });
    p.on('dialog', (d) => d.accept());
    await p.setViewport({ width: w, height: h, deviceScaleFactor: process.env.SHOTS ? 2 : 1, isMobile: mobile, hasTouch: mobile });
    const pre = mobile ? 'mobile-' : '';
    const res = await p.goto(srv.base, { waitUntil: 'networkidle0' });
    ok(res.status() === 200, `${mode}: page loads`);
    ok((await p.$$('.qcard')).length >= 100, `${mode}: full deck shows`);
    await shot(p, pre + 'deck');
    // category filter
    await p.evaluate(() => [...document.querySelectorAll('.cat')].find((b) => b.textContent.startsWith('Behavioral')).click());
    ok((await p.$$('.qcard')).length === 20, `${mode}: Behavioral filter shows 20`);
    await p.select('#roleSel', 'health');
    await p.evaluate(() => [...document.querySelectorAll('.cat')].find((b) => b.textContent.startsWith('Role-specific')).click());
    ok((await p.$$eval('.qcard .tag', (t) => t.map((x) => x.textContent))).every((t) => t === 'Healthcare'), `${mode}: role filter`);
    await p.select('#roleSel', 'all');
    await p.evaluate(() => [...document.querySelectorAll('.cat')].find((b) => b.textContent.startsWith('All')).click());
    await p.type('#search', 'deadline'); await sleep(300);
    ok((await p.$$('.qcard')).length >= 2, `${mode}: search works`);
    await p.$eval('#search', (e) => { e.value = ''; e.dispatchEvent(new Event('input')); }); await sleep(300);
    // write a STAR answer
    await p.click('.qcard[data-id="q14"]'); await sleep(250);
    ok(await p.$eval('#editor', (d) => d.open), `${mode}: editor opens`);
    ok(await p.$eval('#edDelete', (b) => getComputedStyle(b).display === 'none'), `${mode}: no delete on built-in cards`);
    await p.type('#fS', 'At a busy (fictional) bike shop, our repair queue was two weeks behind.');
    await p.type('#fT', 'I needed to get turnaround under a week before spring.');
    await p.type('#fA', 'I sorted jobs by size, set up a quick-fix lane, and texted customers updates.');
    await p.type('#fR', 'Turnaround dropped to 4 days and reviews went up.');
    await sleep(500);
    ok((await p.$eval('#edTime', (e) => e.textContent)).includes('out loud'), `${mode}: speaking time shown`);
    await shot(p, pre + 'star-builder');
    await p.click('.ed-foot .btn.primary'); await sleep(200);
    ok((await p.$eval('#answeredCount', (e) => e.textContent)) === '1', `${mode}: answer saved`);
    // star
    await p.click('.qcard[data-id="q20"] .starbtn');
    await p.select('#onlySel', 'starred');
    ok((await p.$$('.qcard')).length === 1, `${mode}: starred filter`);
    await p.select('#onlySel', 'all');
    // practice
    await p.click('#practiceBtn'); await sleep(200);
    ok(!(await p.$eval('#view-practice', (v) => v.hidden)), `${mode}: practice opens`);
    await p.click('#tStart'); await sleep(2200);
    const t = await p.$eval('#timeLeft', (e) => e.textContent);
    ok(t === '1:28' || t === '1:29' || t === '1:27', `${mode}: timer counts down (${t})`);
    await p.click('#tStart');
    await shot(p, pre + 'practice');
    await p.click('#pNext'); await sleep(100);
    ok((await p.$eval('#pCounter', (e) => e.textContent)).startsWith('Card 2'), `${mode}: next card`);
    await p.click('.rate .btn[data-rate="3"]'); await sleep(400);
    ok((await p.$eval('#pCounter', (e) => e.textContent)).startsWith('Card 3'), `${mode}: rating moves on`);
    // answers
    await p.click('#tab-answers'); await sleep(150);
    ok((await p.$$('#answerList .ans')).length >= 1, `${mode}: answers list`);
    await shot(p, pre + 'answers');
    await p.click('#dlMd');
    ok((await p.$$('#printArea .pq')).length >= 1, `${mode}: print view built`);
    // persists
    await p.reload({ waitUntil: 'networkidle0' });
    ok((await p.$eval('#answeredCount', (e) => e.textContent)) !== '0', `${mode}: answers kept after reload`);
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), `${mode}: no sideways scrolling`);
    ok(outside.length === 0, `${mode}: no outside requests ${outside.join(' ')}`);
    ok(errs.length === 0, `${mode}: no console errors ${errs.join(' | ')}`);
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(fails ? `\n${fails} failed` : '\nall checks passed');
  process.exit(fails ? 1 : 0);
})();
