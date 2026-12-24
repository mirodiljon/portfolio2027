// Loyihalar karuseli: strelkalar, nomlar, barmoq bilan surish, klaviatura, loyiha sahifasidan qaytish.
// node tests/carousel.js [desktop|turn|touch|keys|page|calm|flat]   (yozilmasa hammasi)
'use strict';
const { open, visit, slide, run } = require('./helper');
const only = process.argv[2], want = n => !only || only === n;

const state = p => p.evaluate(() => {
  const li = [...document.querySelectorAll('#reel > li')], tab = [...document.querySelectorAll('#rail button')], box = document.querySelector('#reel'), views = [...(window.__views || [])];
  return {
    n: li.length, tabs: tab.length, at: tab.findIndex(b => b.hasAttribute('aria-current')), front: li.map((x, i) => x.classList.contains('side') ? '' : i).filter(x => x !== '').join(),
    open: li.map((x, i) => x.firstElementChild.inert ? '' : i).filter(x => x !== '').join(), prev: document.querySelector('#prev').getAttribute('aria-disabled'), next: document.querySelector('#next').getAttribute('aria-disabled'),
    // har bir sahna holati: 2 harakatda, 1 tinch, 0 o‘chiq
    gl: li.map(x => { const v = views.find(v => v.el === x.querySelector('.gl')); return v ? (v.on ? (v.rest ? 1 : 2) : 0) : '-'; }).join(''),
    off: Math.round(Math.abs((li.find(x => !x.classList.contains('side')).getBoundingClientRect().left + li.find(x => !x.classList.contains('side')).getBoundingClientRect().right) / 2 - innerWidth / 2)),
    x: Math.round(box.scrollLeft), y: Math.round(scrollY), say: document.querySelector('#reelSay').textContent, focus: document.activeElement.id || document.activeElement.textContent.slice(0, 24), wide: document.documentElement.scrollWidth - innerWidth
  };
});
// karusel to‘xtaguncha kutadi
const rest = async p => { await p.waitForTimeout(120); await p.waitForFunction(() => { const x = document.querySelector('#reel').scrollLeft, same = window.__x === x; window.__n = same ? (window.__n || 0) + 1 : 0; window.__x = x; return window.__n > 4; }, null, { polling: 60, timeout: 8000 }); await p.waitForTimeout(260); };

run('Karusel', async ({ browser, url, ok }) => {
  if (want('turn')) {
    // telefon burilganda yoki oyna kengayganda o‘sha loyiha oldinda qoladi. Ba’zan brauzer ro‘yxatni yangi o‘lchamga sayt o‘lchab ulgurmasdan suradi (tez): shunda ham
    await Promise.all([false, true].map(async tez => {
      const p = await open(browser, { viewport: { width: 1440, height: 900 }, scenes: false }), bad = []; await visit(p, url); await p.evaluate(() => document.querySelector('#projects').scrollIntoView());
      for (const i of [1, 6, 8]) {
        await p.click(`#rail li:nth-child(${i + 1}) button`); await rest(p);
        for (const [w, h] of [[390, 844], [844, 390], [1440, 900]]) {
          if (tez) await p.evaluate(i => addEventListener('resize', () => { const box = document.querySelector('#reel'), li = box.children[i]; box.scrollTo({ left: li.offsetLeft - (box.clientWidth - li.offsetWidth) / 2, behavior: 'instant' }); }, { once: true }), i);
          // oxirgi plastina o‘rtada emas, ro‘yxat oxirida turadi
          await p.setViewportSize({ width: w, height: h }); await rest(p); const s = await state(p); if (s.at !== i || s.front !== String(i) || (i < s.n - 1 && s.off > 2)) bad.push(`${i}: ${w} da ${s.at}, ${s.off} px`);
        }
      }
      ok('ekran burilganda o‘sha loyiha oldinda' + (tez ? ', brauzer oldin sursa ham' : ''), !bad.length && !p.errors.length, [...bad, ...p.errors].join('; ')); await p.context().close();
    }));
  }
  if (want('desktop')) {
    const p = await open(browser, { viewport: { width: 1280, height: 800 } }); await visit(p, url); await slide(p, 'together'); let s = await state(p);
    ok('to‘qqiz loyiha, to‘qqiz nom', s.n === 9 && s.tabs === 9, `${s.n}/${s.tabs}`); ok('birinchisi oldinda', s.at === 0 && s.front === '0' && s.open === '0'); ok('oldingi tugmasi o‘chiq', s.prev === 'true' && s.next === 'false');
    const y = s.y; await p.click('#next'); await rest(p); s = await state(p); ok('keyingi tugmasi', s.at === 1 && s.open === '1', s.at); ok('ovozli xabar', /2\/9$/.test(s.say), s.say);
    for (let i = 0; i < 3; i++) await p.click('#next'); await rest(p); s = await state(p); ok('tez-tez uch marta bosish', s.at === 4, s.at); ok('oldindagi plastina o‘rtada', s.off < 2, s.off);
    await p.click('#rail li:nth-child(9) button'); await rest(p); s = await state(p); ok('nomni bosish', s.at === 8 && s.next === 'true' && s.prev === 'false', s.at);
    await p.click('#prev'); await rest(p); s = await state(p); ok('oldingi tugmasi', s.at === 7, s.at);
    const b = await p.evaluate(() => { const r = document.querySelector('#p-sentinel').getBoundingClientRect(); return [r.right - 14, r.top + r.height * .2]; }); await p.mouse.click(...b); await rest(p); s = await state(p); ok('yonidagi plastinani bosish', s.at === 6, s.at);
    ok('sahifa balandligi joyida qoldi', Math.abs(s.y - y) < 2, `${y} -> ${s.y}`); ok('sahifa yonga surilmaydi', s.wide <= 0, s.wide);
    await p.waitForFunction(() => { const on = [...window.__views].filter(v => v.el.closest('#reel') && v.on); return on.length === 5 && on.every(v => v.ready); }, null, { timeout: 45000 }).catch(() => 0);
    s = await state(p); ok('faqat oldindagi sahna harakatda', s.gl === '000011211', s.gl);
    ok('xato yo‘q', !p.errors.length, p.errors.join(' | ')); await p.context().close();
  }
  if (want('touch')) {
    const p = await open(browser, { viewport: { width: 390, height: 844 } }); await visit(p, url); await slide(p, 'heat'); const c = await p.context().newCDPSession(p);
    const drag = async (x0, y0, x1, y1) => { const T = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); await T('touchStart', x0, y0); for (let i = 1; i <= 8; i++) { await T('touchMove', x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8); await p.waitForTimeout(16); } await T('touchEnd'); await rest(p); };
    const mid = await p.evaluate(() => { const r = document.querySelector('#p-heat .gl').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await drag(mid[0] + 110, mid[1], mid[0] - 130, mid[1] + 6); let s = await state(p); ok('3D model ustida chapga surish', s.at === 2, s.at); ok('plastina o‘rtada to‘xtadi', s.off < 2, s.off);
    await drag(mid[0] - 110, mid[1], mid[0] + 130, mid[1]); s = await state(p); ok('o‘ngga surish', s.at === 1, s.at);
    const y = s.y; await drag(mid[0], mid[1] + 120, mid[0] + 4, mid[1] - 120); s = await state(p); ok('tepaga surish sahifani aylantiradi', s.y > y + 60 && s.at === 1, `${y} -> ${s.y}`);
    ok('sahifa yonga surilmaydi', s.wide <= 0, s.wide); ok('xato yo‘q', !p.errors.length, p.errors.join(' | ')); await p.context().close();
  }
  if (want('keys')) {
    const p = await open(browser, { viewport: { width: 1280, height: 800 } }); await visit(p, url); await slide(p, 'together');
    await p.focus('#rail li:nth-child(1) button'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await rest(p); let s = await state(p); ok('o‘ng strelka ikki marta', s.at === 2 && s.focus.length > 0, `${s.at}, ${s.focus}`);
    ok('fokus nom ustida', await p.evaluate(() => document.activeElement.matches('#rail button[aria-current]')));
    await p.keyboard.press('ArrowLeft'); await rest(p); s = await state(p); ok('chap strelka', s.at === 1, s.at);
    await p.focus('#p-heat .go'); await p.keyboard.press('ArrowRight'); await rest(p); s = await state(p); ok('plastina ichidan strelka', s.at === 2 && await p.evaluate(() => document.activeElement.matches('#rail button[aria-current]')), s.focus);
    await p.focus('#next'); for (let i = 0; i < 6; i++) await p.keyboard.press('Enter'); await rest(p); s = await state(p); ok('oxirida fokus oldingi tugmasiga o‘tadi', s.at === 8 && s.focus === 'prev', `${s.at}, ${s.focus}`);
    await slide(p, 'noise'); await p.focus('#noK'); const v = await p.inputValue('#noK'); await p.keyboard.press('ArrowRight'); await rest(p); s = await state(p); ok('surgichda strelka karuselni surmaydi', s.at === 4 && await p.inputValue('#noK') !== v, s.at);
    const lost = await p.evaluate(() => [...document.querySelectorAll('#reel > li.side :is(a,button,input)')].filter(e => { e.focus(); return document.activeElement === e; }).length); ok('yon plastinalarga fokus tushmaydi', lost === 0, lost);
    ok('xato yo‘q', !p.errors.length, p.errors.join(' | ')); await p.context().close();
  }
  if (want('page')) {
    const p = await open(browser, { viewport: { width: 1280, height: 800 } }); await visit(p, url); await slide(p, 'sumo');
    await p.click('#p-sumo .go'); await p.waitForSelector('#page:not([hidden]) .p-head'); await p.waitForTimeout(400); ok('sahna loyiha sahifasiga ko‘chdi', await p.evaluate(() => !!document.querySelector('#page [data-stage=sumo] .gl.live') && !document.querySelector('#p-sumo .stage')));
    ok('karusel sahnalari o‘chdi', await p.evaluate(() => [...window.__views].filter(v => v.el.closest('#reel') && v.on).length === 0));
    await p.click('#page .back'); await p.waitForTimeout(500); let s = await state(p); ok('qaytganda o‘sha loyiha oldinda', s.at === 3 && s.off < 2, `${s.at}, ${s.off}`); ok('sahna plastinaga qaytdi', await p.evaluate(() => !!document.querySelector('#p-sumo .stage canvas')) && s.gl[3] === '2', s.gl);
    ok('karusel ko‘rinib turibdi', await p.evaluate(() => { const r = document.querySelector('#projects').getBoundingClientRect(); return r.top > -5 && r.top < innerHeight * .3; }));
    // bir loyihadan keyingisiga o‘tib, brauzerning orqaga tugmasi bilan qaytish
    await p.click('#p-sumo .go'); await p.waitForTimeout(300); await p.click('#page nav.next a'); await p.waitForTimeout(400); ok('keyingi loyiha sahifasi', await p.evaluate(() => location.hash === '#noise' && !!document.querySelector('#page [data-stage=noise]') && !!document.querySelector('#p-sumo .stage')));
    await p.evaluate(() => { location.hash = '#projects'; }); await p.waitForTimeout(500); s = await state(p); ok('keyin shu loyiha oldinda', s.at === 4, s.at);
    await p.goto(url + '#printing'); await p.waitForSelector('#page:not([hidden]) .p-head'); await p.evaluate(() => { location.hash = ''; }); await p.waitForTimeout(500); s = await state(p); ok('havola bilan ochilgan sahifadan qaytish', s.at === 8 && s.next === 'true', s.at);
    ok('xato yo‘q', !p.errors.length, p.errors.join(' | ')); await p.context().close();
  }
  if (want('calm')) {
    const p = await open(browser, { viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' }); await visit(p, url); await slide(p, 'together'); await p.click('#next'); await p.waitForTimeout(60); let s = await state(p); ok('harakat kamaytirilganda darrov almashadi', s.at === 1 && s.off < 2, `${s.at}, ${s.off}`);
    ok('yon plastinalar burilmaydi', await p.evaluate(() => [...document.querySelectorAll('#reel > li')].every(li => +li.style.getPropertyValue('--turn') === 0))); ok('xato yo‘q', !p.errors.length, p.errors.join(' | ')); await p.context().close();
  }
  if (want('flat')) {
    // 3D ochilmasa ham karusel ishlaydi: matnli kartalar yonma-yon
    const p = await open(browser, { viewport: { width: 1280, height: 800 }, lib: false }); await p.route('**/three.min.js', r => r.abort()); await p.goto(url); await p.waitForSelector('html.no3d', { timeout: 15000 }); await p.evaluate(() => document.querySelector('#projects').scrollIntoView()); let s = await state(p);
    ok('hamma karta ochiq', s.open.split(',').length === 9 && s.at === 0, s.open); await p.click('#next'); await rest(p); let q = await state(p); ok('bitta karta suriladi', q.at === 1 && q.x > s.x + 200, `${s.x} -> ${q.x}`);
    await p.click('#rail li:nth-child(9) button'); await rest(p); s = await state(p); ok('oxiriga o‘tish', s.next === 'true', s.at); await p.click('#prev'); await rest(p); q = await state(p); ok('oxiridan qaytish', q.x < s.x - 200, `${s.x} -> ${q.x}`); ok('sahifa yonga surilmaydi', s.wide <= 0, s.wide); await p.context().close();
  }
});
