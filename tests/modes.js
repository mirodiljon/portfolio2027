// Sayt har xil sharoitda ochiladi: 3D o‘zi yurganda, harakat kamaytirilganda, 3D’siz brauzerda, internetsiz va papkadan (file://).
// node tests/modes.js [loop|calm|nogl|nolib|file|offline]   (yozilmasa hammasi)
'use strict';
const path = require('path');
const { ROOT, LIB, launch, open, run } = require('./helper');
const only = process.argv[2], want = n => !only || only === n;
// kanvasdagi rasm: necha foizi bo‘yalgan va 0,7 soniyada o‘zgardimi
const ink = (p, q) => p.evaluate(async q => {
  const c = document.querySelector(q + ' canvas'); if (!c) return { full: 0, moved: 0 };
  const grab = () => { const t = document.createElement('canvas'); t.width = 64; t.height = 40; const x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, 64, 40); return x.getImageData(0, 0, 64, 40).data; };
  const a = grab(); let n = 0; for (let i = 3; i < a.length; i += 4) if (a[i] > 8) n++; await new Promise(r => setTimeout(r, 700)); const b = grab(); let d = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 6) d++; return { full: Math.round(n / 25.6), moved: d };
}, q);
const near = async (p, q) => { await p.evaluate(q => document.querySelector(q).scrollIntoView({ block: 'center', behavior: 'instant' }), q); await p.waitForFunction(q => document.querySelector(q).classList.contains('live') || document.querySelector(q + ' .live'), q, { timeout: 30000 }).catch(() => 0); await p.waitForTimeout(500); };

run('Sharoitlar ' + (only || ''), async ({ browser, url, ok }) => {
  for (const calm of [false, true]) if (want(calm ? 'calm' : 'loop')) {
    const p = await open(browser, { viewport: { width: 900, height: 600 }, manual: false, reducedMotion: calm ? 'reduce' : 'no-preference' }); await p.goto(url); await p.waitForSelector('.hero.on', { timeout: 30000 });
    for (const q of ['#gears', '#heGl', '#board', '#roGl']) {
      if (q === '#heGl') { await near(p, '#toGl'); await p.click('#next'); await p.waitForFunction(() => document.querySelector('#rail li:nth-child(2) button').hasAttribute('aria-current') && document.querySelector('#heGl.live'), null, { timeout: 30000 }); await p.waitForTimeout(900); } else await near(p, q);
      const r = await ink(p, q); ok(`${q}: rasm chiqdi, ${calm ? 'tinch turibdi' : 'harakatda'}`, r.full > 3 && (calm ? r.moved < 40 : r.moved > 0 || q === '#board'), JSON.stringify(r));
    }
    ok('xato yo‘q', !p.errors.length, p.errors.join(' | ')); await p.context().close();
  }
  for (const n of ['nogl', 'nolib']) if (want(n)) {
    // nogl: brauzerda 3D yo‘q. nolib: 3D kutubxona hech qayerdan ochilmadi
    const b = n === 'nogl' ? await launch(false) : browser, p = await open(b, { viewport: { width: 390, height: 844 }, lib: n === 'nogl' }); if (n === 'nolib') await p.route('**/three.min.js', r => r.abort());
    await p.goto(url); await p.waitForSelector('html.no3d', { timeout: 20000 }); await p.waitForTimeout(200); const r = await p.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, cards: [...document.querySelectorAll('#reel .card')].filter(c => c.querySelector('h3').textContent && c.querySelector('.go').getClientRects().length && !c.inert).length, empty: [...document.querySelectorAll('#main .gl:not(#heroGl)')].filter(e => e.offsetHeight > 60 && !e.querySelector('img') && !e.textContent.trim()).map(e => e.id || e.className) }));
    ok(`${n}: hamma loyiha matn bilan ko‘rinadi`, r.cards === 9 && r.wide <= 0, JSON.stringify(r)); ok(`${n}: bo‘sh joy qolmagan`, !r.empty.length, r.empty.join()); await p.evaluate(() => { location.hash = 'together'; }); await p.waitForTimeout(200); ok(`${n}: loyiha sahifasida rasmlar bor`, await p.evaluate(() => [...document.querySelectorAll('#page .to-stage img')].filter(i => i.getClientRects().length).length === 2));
    ok('xato yo‘q', !p.errors.length, p.errors.join(' | ')); if (n === 'nogl') await b.close(); else await p.context().close();
  }
  for (const off of [false, true]) if (want(off ? 'offline' : 'file')) {
    // papkadan ikki marta bosib ochish. offline: internet umuman yo‘q, kutubxona js/three.min.js dan olinadi
    const cx = await browser.newContext({ viewport: { width: 1180, height: 760 } }), bad = []; await cx.route(/^https?:/, r => !off && /jsdelivr|unpkg/.test(r.request().url()) ? r.fulfill(LIB) : r.abort()); const p = await cx.newPage(); p.on('pageerror', e => bad.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) bad.push(m.text().slice(0, 160)); });
    await p.goto('file://' + path.join(ROOT, 'index.html') + '#together'); await p.waitForFunction(() => document.querySelector('#page .gl.live') || document.documentElement.classList.contains('no3d'), null, { timeout: 40000 }); await p.waitForTimeout(1500); const r = await ink(p, '#page .to-stage .gl'); ok(`${off ? 'internetsiz' : 'papkadan'}: 3D chiqdi`, !await p.evaluate(() => document.documentElement.classList.contains('no3d')) && r.full > 10, JSON.stringify(r));
    await p.evaluate(() => { location.hash = 'projects'; }); await p.waitForTimeout(1200); await p.click('#next'); await p.waitForFunction(() => document.querySelector('#rail li:nth-child(2) button').hasAttribute('aria-current'), null, { timeout: 8000 }); ok('karusel suriladi', true); ok('xato yo‘q', !bad.length, [...new Set(bad)].join(' | ')); await cx.close();
  }
});
