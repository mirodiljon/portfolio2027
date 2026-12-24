/*
  Sinovlar uchun umumiy yordamchi.
  - Sayt papkasini http orqali, bo‘sh portda ochadi.
  - 3D kutubxonani internetdan emas, js/three.min.js dan beradi.
  - Shriftlarni bir marta yuklab olib, out/fonts ichida saqlaydi: matn kengligi saytdagidek chiqadi.
  - Sahnalar o‘zi yurmaydi, kadrlar __step(n) bilan suriladi: natija har safar bir xil bo‘ladi.
*/
'use strict';
const { execFileSync } = require('child_process');
const crypto = require('crypto'), fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..'), OUT = path.join(__dirname, 'out'), FONTS = path.join(OUT, 'fonts');
fs.mkdirSync(FONTS, { recursive: true });
const LIB = { contentType: 'text/javascript', body: fs.readFileSync(path.join(ROOT, 'js/three.min.js')) };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };

/* ---------- Server ---------- */
// scenes.js ga sinov uchun ikki tutqich qo‘shiladi: __views (barcha sahnalar) va __step (kadrlarni qo‘lda surish)
function hook(code) {
  const loop = 'if (any) raf =', end = '\n  return {\n    boshla';
  if (!code.includes(loop) || !code.includes(end)) throw new Error('js/scenes.js tuzilishi o‘zgargan: helper.js dagi hook() ni moslang');
  return code.replace(loop, 'if (any && !window.__manual) raf =').replace(end, `
  window.__views = views;
  window.__step = (n, dt = 1 / 60) => { for (const v of views) if (v.on && v.built && (!v.rest || v.dirty)) { for (let i = 0; i < (v.rest ? 1 : n); i++) { if (!v.rest) v.time += dt; v.update && v.update(v.rest ? 0 : dt, v.time); } v.dirty = false; v.fresh = true; v.still = false; paint(v); } };${end}`);
}
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]), file = path.join(ROOT, url.endsWith('/') ? url + 'index.html' : url);
  fs.readFile(file, (err, data) => {
    if (err || !file.startsWith(ROOT)) { res.writeHead(url.includes('favicon') ? 204 : 404); return res.end(); }
    res.writeHead(200, { 'content-type': (TYPES[path.extname(file)] || 'text/plain') + ';charset=utf-8' });
    res.end(url === '/js/scenes.js' ? hook(String(data)) : data);
  });
});

// 3D sahnalarsiz tez sinov: scenes.js o‘rniga hech narsa chizmaydigan nusxa beriladi, sahifaning o‘zi esa odatdagidek ishlaydi
const EMPTY = `window.Sahna = (() => {
  const view = () => new Proxy({ built: true, drawn: true, on: true, ready: true }, { get: (o, k) => k in o ? o[k] : () => {} });
  const make = { get: (o, k) => (...a) => { if (k === 'hero') a[1].onReady(); if (k === 'heat') a[2](['Qo‘rg‘ontepa', 'Кургантепа', 'Qorghontepa'], 61, 2, true); return view(); } };
  window.__views = []; return { boshla: () => new Proxy({}, make), refresh() {}, retheme() {}, arena: view };
})();`;

/* ---------- Brauzer ---------- */
const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const NO_GL = ['--disable-gpu', '--disable-software-rasterizer', '--disable-webgl', '--disable-3d-apis'];
const launch = (gl = true) => chromium.launch({ args: gl ? GL : NO_GL });

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
let warned = false;
function font(route) {
  const url = route.request().url(), css = url.includes('googleapis'), file = path.join(FONTS, crypto.createHash('md5').update(url).digest('hex') + (css ? '.css' : '.woff2'));
  try {
    if (!fs.existsSync(file)) { const part = file + '.' + process.pid; fs.writeFileSync(part, execFileSync('curl', ['-sSf', '-m', '20', '-A', UA, url], { maxBuffer: 1 << 26 })); fs.renameSync(part, file); }
    return route.fulfill({ contentType: css ? 'text/css' : 'font/woff2', headers: { 'access-control-allow-origin': '*' }, path: file });
  } catch { if (!warned) { warned = true; console.log('  shriftlar yuklanmadi, oddiy shrift bilan sinaladi'); } return route.abort(); }
}

// yangi oyna. o: Playwright sozlamalari, shuningdek theme ('light'), lang ('ru'), manual (false bo‘lsa sahna o‘zi yuradi), lib (false bo‘lsa 3D kutubxona CDN’dan ochilmaydi),
// scenes (false bo‘lsa 3D sahnalar chizilmaydi, faqat sahifa sinaladi)
async function open(browser, o = {}) {
  const { theme, lang, manual = true, lib = true, scenes = true, ...rest } = o, phone = rest.viewport && rest.viewport.width < 700 && manual;
  const cx = await browser.newContext({ viewport: { width: 1360, height: 850 }, ...(phone ? { hasTouch: true, isMobile: true } : {}), ...rest });
  await cx.route(/fonts\.(googleapis|gstatic)\.com/, font);
  await cx.route(/cdn\.jsdelivr\.net|unpkg\.com/, r => lib ? r.fulfill(LIB) : r.abort());
  if (!scenes) await cx.route('**/js/scenes.js', r => r.fulfill({ contentType: 'text/javascript;charset=utf-8', body: EMPTY }));
  const p = await cx.newPage(); p.errors = [];
  await p.addInitScript(([theme, lang, manual]) => { window.__manual = manual; try { if (theme && !localStorage.rejim) localStorage.rejim = theme; if (lang && !localStorage.til) localStorage.til = lang; } catch { /* xotira yopiq */ } }, [theme, lang, manual]);
  p.on('pageerror', e => p.errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|404|GL Driver/.test(m.text())) p.errors.push(m.text().slice(0, 200)); });
  return p;
}
// sahifani ochib, birinchi 3D sahna tayyor bo‘lishini kutadi
async function visit(p, url, hash = '') {
  await p.goto(url + hash);
  await p.waitForFunction(() => window.__views && document.querySelector('.hero.on'), { timeout: 30000 });
  await p.addStyleTag({ content: 'html{scroll-behavior:auto!important}' });
  return p;
}

// karuselni kerakli loyihaga suradi va uning 3D sahnasi jonlanishini kutadi
async function slide(p, id) {
  await p.evaluate(id => {
    const box = document.querySelector('#reel'), li = document.getElementById('p-' + id); document.querySelector('#projects').scrollIntoView();
    box.scrollTo({ left: li.offsetLeft - (box.clientWidth - li.offsetWidth) / 2, behavior: 'instant' });
  }, id);
  await p.waitForFunction(id => { const li = document.getElementById('p-' + id), gl = li.querySelector('.gl'); return !li.classList.contains('side') && [...window.__views].some(v => v.el === gl && v.on && !v.rest && v.ready); }, id, { timeout: 40000 });
}

/* ---------- Sinovni ishga tushirish ---------- */
// job({ browser, url, ok }) bajariladi. Bitta tekshiruv o‘tmasa ham jarayon 1 kodi bilan tugaydi
async function run(title, job, { gl = true } = {}) {
  const from = Date.now(); let failed = 0, count = 0;
  const ok = (name, pass, note = '') => { count++; if (!pass) failed++; console.log(`  ${pass ? 'ok  ' : 'FAIL'} ${name}${note === '' ? '' : `  [${note}]`}`); };
  await new Promise(done => server.listen(0, done));
  const browser = await launch(gl);
  try { await job({ browser, url: `http://localhost:${server.address().port}/`, ok }); } catch (e) { failed++; console.log('  FAIL skript to‘xtadi:', e.message.slice(0, 400)); }
  await browser.close(); server.close();
  console.log(`== ${title}: ${failed ? failed + ' ta xato' : count + ' ta tekshiruv o‘tdi'}, ${((Date.now() - from) / 1000).toFixed(1)} s`);
  process.exitCode = failed ? 1 : 0;
}

module.exports = { ROOT, OUT, LIB, launch, open, visit, slide, run };
