// Joylashuv: sahifa yonga surilmaydi, matn kesilmaydi va plastinadan chiqmaydi, 13 pikseldan kichik yozuv va mayda tugma yo‘q.
// node tests/layout.js [uz|ru|en] [home|pages]   (yozilmasa hammasi)
'use strict';
const { open, visit, run } = require('./helper');
const only = process.argv.slice(2), langs = ['uz', 'ru', 'en'].filter(l => !only.some(x => x.length === 2) || only.includes(l)), want = n => !only.some(x => x.length > 2) || only.includes(n);
const HOME = [320, 360, 389, 390, 412, 430, 440, 470, 479, 480, 639, 640, 759, 760, 899, 900, 1023, 1024, 1199, 1200, 1280, 1440, 1920], PAGE = [320, 390, 640, 900, 1024, 1200], FORM = [320, 390, 640, 768, 900, 1024, 1280];

const look = () => {
  const out = new Set(), W = innerWidth, seen = e => { const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && e.getClientRects().length; }, say = e => e.textContent.trim().slice(0, 26);
  const wide = document.documentElement.scrollWidth - W; if (wide > 0) out.add('sahifa yonga suriladi: ' + wide);
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('svg,.skip,.vh,.gears,script,style,noscript') || e.tagName === 'CANVAS' || !seen(e)) continue;
    let r = e.getBoundingClientRect(); const leaf = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()), card = e.closest('.card'), s = getComputedStyle(e), label = e.closest('.parts,.course,.he-tag,.ro-tag,.leads');
    // karuselda har bir yozuv o‘z plastinasi ichida, boshqa joyda ekran ichida bo‘lishi kerak
    if (leaf && !label) {
      const q = document.createRange(); q.selectNodeContents(e); const t = q.getBoundingClientRect(), b0 = r; r = t;
      const b = card ? card.getBoundingClientRect() : e.closest('.rail') ? null : { left: 0, right: W, top: -1e6, bottom: 1e6 };
      if (b && (r.left < b.left + (card ? 9 : -1) || r.right > b.right - (card ? 9 : -1) || r.top < b.top - 1 || r.bottom > b.bottom + 1)) out.add(`chetga chiqdi: ${say(e)} ${Math.round(r.left - b.left)}..${Math.round(b.right - r.right)}, past ${Math.round(b.bottom - r.bottom)}`);
      if (s.display !== 'inline' && e.clientWidth && e.scrollWidth > e.clientWidth + 2 && !e.matches('.go')) out.add(`kesildi: ${say(e)} ${e.scrollWidth}>${e.clientWidth}`); r = b0;
      if (parseFloat(s.fontSize) < 13) out.add(`mayda yozuv: ${say(e)} ${s.fontSize}`);
    }
    if (/^(A|BUTTON|INPUT|TEXTAREA)$/.test(e.tagName) && e.type !== 'range' && (r.height < 43.5 || r.width < 34) && s.display !== 'inline') out.add(`mayda tugma: ${say(e)} ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  // tepadagi qator: ism, tillar, mavzu tugmasi va menyu bir-biriga tegmaydi va ekranga sig‘adi
  const top = [...document.querySelectorAll('.top .logo svg,.top .logo b,.langs button,#theme,#burger,#menu a')].filter(seen).map(e => [say(e) || e.id || 'belgi', e.getBoundingClientRect()]);
  for (const [a, p] of top) if (p.left < -.5 || p.right > W + .5) out.add(`tepada ekrandan chiqdi: ${a}`);
  for (let i = 0; i < top.length; i++) for (let j = i + 1; j < top.length; j++) { const [a, p] = top[i], [b, q] = top[j]; if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > .5 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > .5) out.add(`tepada ustma-ust: ${a} / ${b}`); }
  // plastina ichida matn bloklari ustma-ust tushmaydi
  for (const c of document.querySelectorAll('#reel .card')) {
    const L = [...c.querySelectorAll('h3,.stat,.text > p,.links a,.facts div,.steps li,.note,.cap,.btn,.knob,.ramp,.be-now,.day,.lim,.now,.flow4 li')].filter(e => seen(e) && e.textContent.trim()).map(e => { const q = document.createRange(); q.selectNodeContents(e); return [e, e.matches('.btn,.knob,.day') ? e.getBoundingClientRect() : q.getBoundingClientRect()]; });
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const [a, p] = L[i], [b, q] = L[j]; if (a.contains(b) || b.contains(a)) continue; const x = Math.min(p.right, q.right) - Math.max(p.left, q.left), y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (x > 1 && y > 2) out.add(`ustma-ust: ${say(a)} / ${say(b)} ${Math.round(x)}x${Math.round(y)}`); }
  }
  return [...out];
};

run('Joylashuv ' + langs.join(' '), async ({ browser, url, ok }) => {
  await Promise.all(langs.map(async lang => {
    const p = await open(browser, { viewport: { width: 1280, height: 850 }, lang, scenes: false }); await p.route('**/api/xabar', r => r.fulfill({ status: 204 })); await visit(p, url); const bad = {}, ids = await p.evaluate(() => [...document.querySelectorAll('#reel > li')].map(li => li.id.slice(2)));
    await p.addStyleTag({ content: '#reel .card{transform:none!important}*,*::before,*::after{transition:none!important}' });
    for (const id of [want('home') && '', ...(want('pages') ? ids : [])]) {
      if (id === false) continue; await p.evaluate(id => { location.hash = id || 'projects'; }, id); await p.waitForTimeout(60);
      for (const w of id ? PAGE : HOME) { await p.setViewportSize({ width: w, height: 850 }); await p.waitForTimeout(70); for (const x of await p.evaluate(look)) (bad[`${id || 'bosh sahifa'}: ${x.replace(/ [\d.x>,-]+(\.\.|px)?.*$/, '')}`] ||= []).push(`${w} ${x.match(/[\d.x>-]+(\.\..*|px)?$/) || ''}`); }
    }
    // formaning yashirin holatlari: xatolar, yuborilmagan xabar, tasdiq
    if (want('home')) {
      await p.evaluate(() => { location.hash = 'contact'; }); await p.click('#send');
      for (const holat of ['xatolar', 'ketmadi', 'tg_izoh', 'yetdi']) {
        await p.evaluate(h => { const $ = q => document.querySelector(q), t = SOZ[h] && SOZ[h][['uz', 'ru', 'en'].indexOf(document.documentElement.lang)]; if (h === 'ketmadi') { $('#fail').hidden = false; $('#fail p').textContent = t; } if (h === 'tg_izoh') { $('#form').classList.add('direct'); $('#fail p').textContent = ''; $('#viaTg').classList.remove('alt'); $('#viaTg').textContent = SOZ.tg_yubor[['uz', 'ru', 'en'].indexOf(document.documentElement.lang)]; $('#form > .note').textContent = t; } if (h === 'yetdi') { $('#form').hidden = true; $('#done').hidden = false; $('#done p').textContent = t.replace('{ism}', 'Abdurahmon Mirzakarimov').replace('{tel}', '+998\u00a090\u00a0123\u00a045\u00a067'); } }, holat);
        for (const w of FORM) { await p.setViewportSize({ width: w, height: 850 }); await p.waitForTimeout(40); for (const x of await p.evaluate(look)) (bad[`forma, ${holat}: ${x}`] ||= []).push(w); }
      }
    }
    const L = Object.entries(bad); ok(`${lang}: ${HOME.length} xil kenglik, ${ids.length} ta loyiha sahifasi`, !L.length && !p.errors.length, L.length ? '\n    ' + L.map(([k, v]) => `${k}  (${v.join('; ')})`).join('\n    ') : p.errors.join()); await p.context().close();
  }));
});
