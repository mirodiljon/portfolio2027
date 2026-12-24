// Matnning fonga nisbatan aniqligi (WCAG): oddiy matn kamida 4.5, yirik matn kamida 3. Gradientli fonda eng yomon nuqtasi olinadi.
// node tests/contrast.js [dark|light]
'use strict';
const { open, visit, run } = require('./helper');
const themes = process.argv[2] ? [process.argv[2]] : ['dark', 'light'];

const look = () => {
  const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgb = s => { c.clearRect(0, 0, 1, 1); c.fillStyle = '#000'; c.fillStyle = s; c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = q => { const f = q.slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; }, over = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  // elementdan yuqoriga: qatlamlar, birinchi to‘la rangligacha. Har qatlamda bir nechta rang bo‘lishi mumkin (gradient)
  const back = e => {
    const L = [], q = document.createRange(); q.selectNodeContents(e); const t = q.getBoundingClientRect(), y = (t.top + t.bottom) / 2;
    for (let n = e; n; n = n.parentElement) {
      const box = n.getBoundingClientRect(); if (n !== document.body && (y < box.top - 1 || y > box.bottom + 1)) continue; // matn bu qatlamdan tashqarida turibdi
      const s = getComputedStyle(n), b = getComputedStyle(n, '::before'), own = [];
      if (b.content !== 'none' && b.position === 'absolute' && parseFloat(b.width) >= n.clientWidth - 2 && parseFloat(b.height) >= n.clientHeight - 2) own.push([rgb(b.backgroundColor)]);
      const g = (s.backgroundImage.match(/(?:rgba?|color|oklab|oklch)\([^()]*\)/g) || []).map(rgb).filter(x => x[3] > .98); if (g.length) own.push(g); own.push([rgb(s.backgroundColor)]);
      for (const x of own) if (x.some(q => q[3] > .02)) { L.push(x); if (x.every(q => q[3] > .98)) return L; }
    }
    return L;
  };
  const bad = {}; let n = 0, min = 99;
  for (const e of document.querySelectorAll('body *')) {
    if (![...e.childNodes].some(t => t.nodeType === 3 && t.textContent.trim()) || e.closest('svg,.vh,.skip,.gears,script,style,noscript') || !e.getClientRects().length) continue; const s = getComputedStyle(e); if (s.visibility === 'hidden') continue;
    let bg = [[7, 9, 12, 1]]; for (const x of back(e).reverse()) bg = x.flatMap(q => bg.map(b => over(q, b))).slice(0, 40);
    const px = parseFloat(s.fontSize), big = px >= 24 || (px >= 18.66 && +s.fontWeight >= 600), r = Math.min(...bg.map(b => ratio(over(rgb(s.color), b), b))); n++; min = Math.min(min, r);
    if (r < (big ? 3 : 4.5)) bad[(e.className || e.tagName) + ' < ' + (e.parentElement.className || e.parentElement.tagName)] ??= `${r.toFixed(2)} "${e.textContent.trim().slice(0, 28)}"`;
  }
  return { n, min: min.toFixed(2), bad };
};

run('Kontrast', async ({ browser, url, ok }) => {
  await Promise.all(themes.map(async theme => {
    const p = await open(browser, { viewport: { width: 1280, height: 850 }, theme, scenes: false }); await visit(p, url); await p.addStyleTag({ content: '*,*::before,*::after{transition:none!important}' }); let min = 99, n = 0; const bad = [];
    for (const h of ['projects', ...await p.evaluate(() => [...document.querySelectorAll('#reel > li')].map(li => li.id.slice(2)))]) { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(80); const r = await p.evaluate(look); n += r.n; min = Math.min(min, r.min); for (const k in r.bad) bad.push(`#${h} ${k}: ${r.bad[k]}`); }
    ok(`${theme}: ${n} ta yozuv, eng pasti ${min}`, !bad.length && !p.errors.length, bad.length ? '\n    ' + bad.join('\n    ') : p.errors.join()); await p.context().close();
  }));
});
