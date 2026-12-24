// 3D model ustidagi yorliqlar bir-birini va matnni yopmaydi, plastinadan chiqmaydi.
// node tests/labels.js [uz|ru|en] [gears,heat,sumo,sentinel,education,ros] [390,1280 ...]
'use strict';
const { open, visit, run } = require('./helper');
const a = process.argv.slice(2), lang = a.find(x => /^(uz|ru|en)$/.test(x)) || 'uz', ids = (a.find(x => /^[a-z,]{3,}$/.test(x)) || 'gears,heat,sumo,sentinel,education,ros').split(','), W = (a.find(x => /^\d/.test(x)) || '360,390,768,1024,1200,1440,1920').split(',').map(Number);

const look = ({ sel, card }) => {
  const g = document.querySelector(sel), v = [...window.__views].find(v => v.el === g), out = new Set(); if (!v || !v.built) return ['sahna qurilmadi'];
  const box = g.closest('.card') || g.closest('.slot,.ros'), knob = g.closest('.su-stage') && document.querySelector('#suK'); if (knob) { knob.value = 100; knob.dispatchEvent(new Event('input', { bubbles: true })); }
  const seen = e => { const s = getComputedStyle(e); return e.getClientRects().length && s.visibility !== 'hidden' && +s.opacity > .05 && +getComputedStyle(e.parentNode).opacity > .05 && e.textContent.trim(); }, say = e => e.textContent.trim().slice(0, 18);
  const check = when => {
    const B = card ? box.getBoundingClientRect() : { left: 0, right: innerWidth, top: -1e6, bottom: 1e6 }, L = [...box.querySelectorAll('.course p,.parts.mini span,.he-tag,.ro-tag,.ro-state,.ro-view,.su-stage .parts button,.su-stage .note,.su-stage .knob')].filter(seen).map(e => [e, e.getBoundingClientRect()]);
    const T = card ? [...box.querySelectorAll('.text :is(h3,p,a,dt,dd,b)')].filter(seen).flatMap(e => { const q = document.createRange(); q.selectNodeContents(e); return [...q.getClientRects()].filter(r => r.width > 2).map(r => [e, r]); }) : [];
    const over = (a, b, pad = 1) => { const x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); return x > pad && y > pad ? `${Math.round(x)}x${Math.round(y)}` : ''; };
    L.forEach(([e, r], i) => {
      if (r.left < B.left - 1 || r.right > B.right + 1 || r.top < B.top - 1 || r.bottom > B.bottom + 1) out.add(`${when} chetga chiqdi: ${say(e)} ${Math.round(r.left - B.left)}..${Math.round(B.right - r.right)}`);
      for (const [f, q] of L.slice(i + 1)) { const z = over(r, q); if (z) out.add(`${when} ustma-ust: ${say(e)} / ${say(f)} ${z}`); }
      for (const [f, q] of T) { const z = over(r, q); if (z) out.add(`${when} matnni yopdi: ${say(e)} / ${say(f)} ${z}`); }
    });
  };
  // sahna chizilmasdan suriladi: bir necha soniyalik harakat bir zumda o‘tadi
  let t = (window.__q || 200); const go = n => { for (let i = 0; i < n; i++) v.update(1 / 60, t += 1 / 60); }; go(120); check('tinch');
  if (v.yaw0 !== undefined && !g.closest('.he-stage')) for (const y of [v.yaw0 - .5, v.yaw0 + .5]) { for (let i = 0; i < 80; i++) { v.toYaw = y; go(1); } check('burilganda'); }
  if (g.closest('.he-stage')) for (let i = 0; i < 12; i++) { go(140); check('vaqt o‘tib'); }
  window.__q = t; return [...out];
};

// tishli g‘ildirak nomi gardishning yorug‘ halqasi ichida turadi, chetiga tegmaydi. Qaytaradi: nomi va halqagacha qolgan joy (piksel)
const hubs = () => {
  const el = document.querySelector('#gears'), v = [...window.__views].find(v => v.el === el), box = el.getBoundingClientRect(), G = v.scene.children.filter(g => g.userData.r);
  const at = (x, z) => { const p = new THREE.Vector3(x, 2.94, z).project(v.cam); return [(p.x + 1) / 2 * box.width, (1 - p.y) / 2 * box.height]; };
  return [...el.querySelectorAll('span')].map((s, i) => { const { x, z } = G[i].position, q = G[i].userData.r * .544 - .16, [cx, cy] = at(x, z), rx = at(x + q, z)[0] - cx, ry = Math.abs(at(x, z + q)[1] - cy), b = s.getBoundingClientRect(); return [s.textContent, Math.round(rx * Math.sqrt(Math.max(0, 1 - (b.height / 2 / ry) ** 2)) - b.width / 2)]; });
};

run(`Yorliqlar ${lang}`, async ({ browser, url, ok }) => {
  const p = await open(browser, { viewport: { width: W[0], height: 900 }, lang }); await visit(p, url); const pages = W.filter(w => w !== 360 && w !== 1200);
  for (const id of ids) {
    if (id === 'gears') {
      const bad = [], gap = []; for (const w of W) {
        await p.setViewportSize({ width: w, height: 900 }); await p.evaluate(() => { location.hash = ''; document.querySelector('#gears').scrollIntoView({ block: 'center' }); }); await p.waitForFunction(() => { const v = [...window.__views].find(v => v.el.id === 'gears'); return v && v.built && v.on; }, null, { timeout: 30000 }); await p.waitForTimeout(280);
        for (const [name, d] of await p.evaluate(hubs)) { gap.push(d); if (d < 3) bad.push(`${w}: ${name} ${d}`); }
      }
      ok('tishli g‘ildirak nomlari', !bad.length, bad.length ? '\n    ' + bad.join('\n    ') : `eng kami ${Math.min(...gap)} px`); continue;
    }
    const ros = id === 'ros'; for (const card of ros ? [false] : [true, false]) {
      const bad = []; await p.evaluate(h => { location.hash = h; }, card ? 'projects' : ros ? 'goals' : id); await p.waitForTimeout(150);
      for (const w of card || ros ? W : pages) {
        await p.setViewportSize({ width: w, height: 900 }); await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); const sel = ros ? '#roGl' : (card ? '#reel ' : '#page ') + (await p.evaluate(id => '#' + document.querySelector(`[data-stage=${LOYIHA[id].stage}] .gl`).id, ros ? 'heat' : id));
        await p.evaluate(({ sel, id, card }) => { document.querySelector(sel).scrollIntoView({ block: 'center' }); if (card) { const box = document.querySelector('#reel'), li = document.getElementById('p-' + id); box.scrollTo({ left: li.offsetLeft - (box.clientWidth - li.offsetWidth) / 2, behavior: 'instant' }); } }, { sel, id, card });
        await p.waitForFunction(({ sel, id, card }) => { const v = [...window.__views].find(v => v.el === document.querySelector(sel)); return v && v.built && v.on && (!card || !v.rest && !document.getElementById('p-' + id).classList.contains('side')); }, { sel, id, card }, { timeout: 30000 }); await p.waitForTimeout(280);
        for (const x of await p.evaluate(look, { sel, card })) bad.push(`${w}: ${x}`);
      }
      ok(`${id}, ${ros ? 'maqsadlar' : card ? 'karusel' : 'loyiha sahifasi'}`, !bad.length, bad.length ? '\n    ' + bad.join('\n    ') : '');
    }
  }
  ok('xato yo‘q', !p.errors.length, p.errors.join(' | '));
});
