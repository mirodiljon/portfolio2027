/* Sahifa boshqaruvi: til, mavzu, menyu, loyiha sahifalari, aloqa formasi va 3D sahnalarni ulash */
'use strict';
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const root = document.documentElement, keep = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* xotira yopiq bo‘lsa ham sayt ishlayveradi */ } }
  };

  /* ---------- Til ---------- */
  const TIL = ['uz', 'ru', 'en'], uz = {};
  $$('[data-t]').forEach(e => { uz[e.dataset.t] = e.textContent; });
  let til = TIL.includes(keep.get('til')) ? keep.get('til') : 'uz';
  const L = a => a[Math.min(TIL.indexOf(til), a.length - 1)];          // [uz, ru, en] dan kerakligi
  const t = k => til === 'uz' ? uz[k] : MATN[k][TIL.indexOf(til) - 1]; // index.html kaliti bo‘yicha
  const s = k => L(SOZ[k]);
  let brStep = 0, toStep = 0, page = null, ro = { st: 'plan', cur: -1 }, school = null;

  function speak() {
    root.lang = til;
    $$('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
    $$('[data-aria]').forEach(e => e.setAttribute('aria-label', s(e.dataset.aria))); $$('[data-alt]').forEach(e => { e.alt = s(e.dataset.alt); });
    $$('.langs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === til));
    $('#heroGl').setAttribute('aria-label', s('robot')); $('#burger').setAttribute('aria-label', s('menyu'));
    $('#brCap').textContent = L(SOZ.koprik[brStep]); caption(); nightLabel(); ros(); reel.label(); contact.label(); if (school) school.label();
    $('meta[name=description]').content = s('tavsif');
    title();
  }
  const title = () => { if (page) document.title = name(page) + ' | Mirodil Qosimov'; else if (til !== 'uz' || document.title.includes('|') || document.title.includes(':')) document.title = s('sarlavha'); };
  const caption = () => { $('#toCap').textContent = t(`to_${toStep + 1}h`) + ': ' + t(`to_${toStep + 1}p`); };
  // ROS robotining hozirgi ishi va maqsadi
  const goals = $$('#goalList button'), ros = () => { const g = goals[ro.cur], x = $('#roState'); x.dataset.st = ro.st; $('b', x).textContent = s('ro_' + ro.st); if (g) $('#roTag').textContent = g.textContent; $('#roGoal').textContent = g ? g.textContent : ''; };
  $$('.langs button').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.lang === til) return; til = b.dataset.lang; keep.set('til', til); speak(); if (page) draw(page); if (V.ready) Sahna.refresh();
  }));

  /* ---------- Yorug‘ / tungi rejim ---------- */
  // sayt tungi ko‘rinishda ochiladi, yorug‘ rejim faqat tugma bosilganda yoqiladi va eslab qolinadi
  const night = () => root.dataset.mode !== 'light';
  const nightLabel = () => { $('#theme').setAttribute('aria-label', s(night() ? 'kun' : 'tun')); $('meta[name=theme-color]').content = night() ? '#07090c' : '#e9edf0'; };
  $('#theme').addEventListener('click', () => { if (night()) root.dataset.mode = 'light'; else delete root.dataset.mode; keep.set('rejim', night() ? 'dark' : 'light'); nightLabel(); if (V.ready) { Sahna.retheme(); reel.arrange(); } });

  /* ---------- Menyu va yuqori panel ---------- */
  const burger = $('#burger'), menu = open => { root.classList.toggle('menu', open); burger.setAttribute('aria-expanded', open); };
  burger.addEventListener('click', () => menu(!root.classList.contains('menu')));
  $('#menu').addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu')) { menu(false); burger.focus(); } });
  // menyuda hozirgi bo‘lim: ekranning yuqori yarmiga yetib kelgan oxirgi bo‘lim
  const links = $$('#menu a:not(.only-small)'), parts = $$('#main > section[id]');
  const bar = () => {
    $('#top').classList.toggle('solid', scrollY > 30 || !!page);
    const now = page ? 'projects' : (parts.filter(x => x.getBoundingClientRect().top < innerHeight * .45).pop() || {}).id;
    links.forEach(a => a.getAttribute('href') === '#' + now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  };
  addEventListener('scroll', bar, { passive: true });
  // portret orqasidagi fon kursorga qarab biroz siljiydi: odam plitadan oldinda turgandek ko‘rinadi
  const me = $('.portrait');
  me.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const b = me.getBoundingClientRect(); me.style.setProperty('--x', ((e.clientX - b.left) / b.width - .5).toFixed(3)); me.style.setProperty('--y', ((e.clientY - b.top) / b.height - .5).toFixed(3)); }, { passive: true });
  me.addEventListener('pointerleave', () => { me.style.removeProperty('--x'); me.style.removeProperty('--y'); });

  /* ---------- Loyiha sahifalari: #together, #sumo … ---------- */
  const IDS = Object.keys(LOYIHA), home = new Map(), V = {};
  const name = id => { const n = LOYIHA[id].nom; return typeof n === 'string' ? t(n) : L(n); };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const put = (p, ...c) => { p.append(...c.filter(Boolean)); return p; };
  const link = (href, text, cls = 'go') => { const a = el('a', cls, text); a.href = href; return a; };

  function flow(list) {
    const f = el('div', 'flow');
    for (const n of list) {
      if (n.nest) { const d = el('div', 'nest'); d.append(el('b', '', L(n.nest))); for (const [h, x] of n.items) put(d, put(el('p', '', h), el('span', '', L(x)))); f.append(d); }
      else if (n.col) { const d = el('div', 'col'); for (const x of n.col) d.append(put(el('p'), el('b', '', L(x)))); f.append(d); }
      else if (n.b) f.append(put(el('div', n.y ? 'y' : ''), el('b', '', L(n.b)), n.s && el('span', '', L(n.s))));
      else { const i = el('i', n.two ? 'two' : ''); if (n.em) i.append(el('em', '', L(n.em))); f.append(i); }
    }
    return f;
  }
  function block(b) {
    const x = el('section', b.wide ? 'wide' : ''); x.append(el('h2', '', L(b.h)));
    if (b.p) x.append(el('p', '', L(b.p)));
    if (b.img) { const m = el('img'); [m.src, m.width, m.height] = b.img; m.alt = L(b.alt); m.loading = 'lazy'; x.append(put(el('figure'), m, el('figcaption', 'note', L(b.cap)))); }
    if (b.ul) { const u = el('ul', 'list' + (b.plan ? ' plan' : '')); b.ul.forEach(i => u.append(el('li', '', L(i)))); x.append(u); }
    if (b.flow) x.append(flow(b.flow));
    if (b.swatch) { const u = el('ul', 'swatch'); for (const [c, ink, n] of b.swatch) { const li = put(el('li'), el('b', '', c), el('span', '', L(n))); li.style.cssText = `background:${c};color:${ink}`; u.append(li); } x.append(u); }
    if (b.months) x.append(put(el('div', 'months'), ...b.months.map(([a, c]) => put(el('div'), el('b', '', L(a)), el('span', '', L(c))))));
    if (b.rows) x.append(put(el('div', 'rows'), ...b.rows.map(([a, c]) => put(el('div'), el('b', '', L(a)), el('span', '', L(c))))));
    if (b.arena && !root.classList.contains('no3d')) { const r = el('ul', 'read'); ['chap', 'old', 'ong'].forEach(k => r.append(put(el('li'), el('span', '', s(k)), el('b', '', s('yoq'))))); x.append(arenaBox, r); arenaRead = r; }
    return x;
  }
  const arenaBox = el('div', 'gl arena'); let arenaRead = null;

  function draw(id) {
    const P = LOYIHA[id], box = $('#page'), nxt = IDS[(IDS.indexOf(id) + 1) % IDS.length], stage = $(`[data-stage="${P.stage}"]`);
    if (!home.has(stage)) { const c = document.createComment(P.stage); stage.before(c); home.set(stage, c); }
    const head = put(el('header', 'p-head'), link('#projects', s('ortga'), 'back'),
      put(el('div'), el('h1', name(id).length > 36 || name(id).split(' ').some(w => w.length > 14) ? 'long' : '', name(id)), el('p', 'stat ' + P.led, t(P.holat))),
      put(el('div'), el('p', 'lead', t(P.d)), put(el('p', 'tech'), ...[L(P.soha), ...P.tex].map(x => el('span', '', x))), (P.git || P.sayt) && put(el('p', 'links'), P.sayt && link(P.sayt, t('he_open'), 'btn'), P.git && link(P.git, s('kod'), 'go out'))));
    const slot = put(el('div', 'slot f-' + id), stage);
    const body = put(el('div', 'p-body'), put(el('section', 'aim'), el('p', '', L(P.maqsad))), ...P.bloklar.map(block));
    const nav = put(el('nav', 'next'), el('span', '', s('keyingi')), link('#' + nxt, name(nxt)));
    box.replaceChildren(head, slot, body, nav);
    if (V.stages) V.stages[P.stage].stage(null);
    if (P.stage === 'sumo' && V.ready) { V.arena ||= Sahna.arena(arenaBox, r => { if (arenaRead) $$('li', arenaRead).forEach((li, i) => { li.classList.toggle('on', r[i] !== null); $('b', li).textContent = r[i] === null ? s('yoq') : r[i] + ' ' + s('sm'); }); }); }
    if (V.ready) requestAnimationFrame(() => Sahna.refresh());
  }
  const back = () => { home.forEach((c, st) => { if (st.parentNode !== c.parentNode) c.after(st); }); };

  function route() {
    const h = location.hash.slice(1), was = page;
    if (IDS.includes(h)) {
      if (was) back(); page = h; $('#main').hidden = true; $('#page').hidden = false; draw(h); reel.arrange(); root.style.scrollBehavior = 'auto'; scrollTo(0, 0); root.style.scrollBehavior = '';
    } else if (was) {
      // loyiha sahifasidan qaytganda karusel o‘sha loyihada turadi
      back(); page = null; $('#page').hidden = true; $('#page').replaceChildren(); $('#main').hidden = false;
      const to = document.getElementById(h || 'projects'); root.style.scrollBehavior = 'auto'; if (to) to.scrollIntoView(); root.style.scrollBehavior = ''; reel.show(was);
      if (V.ready) requestAnimationFrame(() => Sahna.refresh());
    }
    bar(); title();
  }
  addEventListener('hashchange', route);

  /* ---------- Loyihalar karuseli ---------- */
  // Surish brauzerning o‘zida bajariladi (scroll-snap), shuning uchun telefonda ham silliq. Bu yerda: nomlar qatori,
  // strelkalar, yon plastinalarning burilishi va 3D sahnalar navbati
  const reel = (() => {
    const deck = $('#deck'), box = $('#reel'), rail = $('#rail'), prev = $('#prev'), next = $('#next'), calm = matchMedia('(prefers-reduced-motion: reduce)');
    const slides = [...box.children], ids = slides.map(li => li.id.slice(2)), end = ids.length - 1, limit = (v, a, b) => Math.max(a, Math.min(b, v)), flat = () => root.classList.contains('no3d');
    let snap = [], pins = [], at = 0, to = null, moving = false, seen = false, near = false, timer = 0, busy = false, used = false, views = null, width = 0, rolled = -1e4;
    const cards = slides.map(li => $('.card', li)), tabs = ids.map((id, i) => { const b = el('button', LOYIHA[id].led); b.type = 'button'; b.addEventListener('click', () => go(i)); rail.append(put(el('li'), b)); return b; });
    const facts = slides.map(li => { const d = el('dl', 'facts'); $('.links', li).before(d); return d; });

    function label() {
      ids.forEach((id, i) => {
        const P = LOYIHA[id]; tabs[i].textContent = P.qisqa ? L(P.qisqa) : name(id); cards[i].setAttribute('aria-label', `${name(id)}, ${i + 1}/${end + 1}`); $('h3', cards[i]).classList.toggle('long', name(id).length > 36);
        // telefonda tavsifning faqat birinchi gapi ko‘rinadi, to‘lig‘i loyiha sahifasida
        const d = $(`[data-t="${P.d}"]`, cards[i]), x = t(P.d), k = x.search(/[.!?] /) + 1; d.replaceChildren(x.slice(0, k || x.length), k ? el('span', 'rest', x.slice(k)) : '');
        facts[i].replaceChildren(...[[s('soha'), L(P.soha)], [s('tex'), P.tex.join(', ')]].filter(x => x[1]).map(([a, b]) => put(el('div'), el('dt', '', a), el('dd', '', b))));
      });
      measure();
    }
    // har bir plastina to‘xtaydigan joy va nomlar qatoridagi o‘rni
    function measure() {
      const W = box.clientWidth, max = box.scrollWidth - W; if (!W) return;
      snap = slides.map(li => limit(flat() ? li.offsetLeft - slides[0].offsetLeft : li.offsetLeft - (W - li.offsetWidth) / 2, 0, max)); pins = tabs.map(b => [b.parentNode.offsetLeft, b.offsetWidth]);
      if (W !== width) { width = W; if (!moving) go(at, true); mark(); } place(); edge();
    }
    const edge = () => { const x = rail.scrollLeft; rail.classList.toggle('less', x > 4); rail.classList.toggle('more', x < rail.scrollWidth - rail.clientWidth - 4); };
    rail.addEventListener('scroll', edge, { passive: true });
    // karuselning hozirgi o‘rni: 2.5 = uchinchi va to‘rtinchi plastinaning o‘rtasi
    const where = () => { const x = box.scrollLeft; if (x >= snap[end] - 1) return end; let k = 0; while (k < end - 1 && x >= snap[k + 1]) k++; return limit(k + (x - snap[k]) / (snap[k + 1] - snap[k] || 1), 0, end); };
    function place() {
      if (!snap.length) return; const p = where(), n = Math.round(p), a = Math.floor(p), b = Math.min(end, a + 1), u = calm.matches ? Math.round(p - a) : p - a;
      slides.forEach((li, i) => { const d = calm.matches ? Math.sign(i - n) : limit(i - p, -1, 1); li.style.setProperty('--turn', calm.matches ? 0 : d.toFixed(4)); li.style.setProperty('--near', (1 - Math.abs(d)).toFixed(4)); });
      [0, 1].forEach(k => { const v = pins[a][k] + (pins[b][k] - pins[a][k]) * u; rail.style.setProperty(k ? '--s' : '--x', k ? (v / 100).toFixed(4) : v.toFixed(1) + 'px'); });
      if (n !== at) { at = n; mark(); arrange(); }
    }
    // oldindagi loyiha: nomi yonadi, qolgan plastinalar bosilganda oldinga chiqadi
    function mark() {
      const held = document.activeElement;
      tabs.forEach((b, i) => i === at ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
      slides.forEach((li, i) => { const side = i !== at && !flat(); li.classList.toggle('side', side); cards[i].inert = side; });
      prev.setAttribute('aria-disabled', at === 0); next.setAttribute('aria-disabled', at === end);
      if (held === prev && at === 0) next.focus({ preventScroll: true }); if (held === next && at === end) prev.focus({ preventScroll: true });
      if (pins.length) rail.scrollTo({ left: pins[at][0] - (rail.clientWidth - pins[at][1]) / 2, behavior: calm.matches ? 'instant' : 'smooth' });
    }
    function go(i, now) { to = limit(i, 0, end); if (snap.length) box.scrollTo({ left: snap[to], behavior: now || calm.matches ? 'instant' : 'smooth' }); }
    function step(d) {
      const from = to !== null ? to : at; let i = from + d; while (i > 0 && i < end && snap[i] === snap[from]) i += d;
      if (i < 0 || i > end) return false; go(i); $('#reelSay').textContent = cards[i].getAttribute('aria-label'); return true;
    }
    prev.addEventListener('click', () => step(-1)); next.addEventListener('click', () => step(1));
    deck.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d || e.ctrlKey || e.altKey || e.metaKey || e.target.matches('input')) return;
      e.preventDefault(); if (step(d) && !e.target.matches('.turn')) tabs[to].focus({ preventScroll: true });
    });
    box.addEventListener('click', e => { const i = slides.indexOf(e.target.closest('#reel > li')); if (i >= 0 && slides[i].classList.contains('side')) go(i); });
    for (const n of ['pointerdown', 'wheel']) box.addEventListener(n, () => { to = null; }, { passive: true });
    // to‘xtaganda oldindagi sahna jonlanadi. Yorliqlar qayta o‘lchanadi: plastina endi burilmagan
    const stop = () => { clearTimeout(timer); if (!moving) return; moving = false; to = null; arrange(); const v = views && views[at]; if (v && !page) v.refresh(); };
    // ekran eni o‘zgargan bo‘lsa, avval o‘lchanadi: eski o‘lcham bilan hisoblansa, karusel boshqa loyihaga sakrab ketardi
    box.addEventListener('scroll', () => { if (box.clientWidth !== width) return measure(); place(); if (!moving) { moving = used = true; arrange(); } clearTimeout(timer); timer = setTimeout(stop, 170); }, { passive: true });
    box.addEventListener('scrollend', stop);
    const ro = new ResizeObserver(measure); [box, ...tabs].forEach(e => ro.observe(e));

    /* 3D navbati: oldindagi sahna harakatda, ikki yonidagilar bitta kadrda tinch turadi, uzoqdagilarning kichik surati qoladi */
    // yangi sahna faqat sahifa tinch turganda quriladi: aylantirayotganda qotish bo‘lmaydi
    addEventListener('scroll', () => { rolled = performance.now(); }, { passive: true });
    const quiet = () => performance.now() - rolled > 220;
    function arrange() {
      if (!views) return;
      const goal = moving ? to : at;
      views.forEach((v, i) => {
        if (ids[i] === page) return; const far = Math.abs(i - at), soon = goal !== null && Math.abs(i - goal) < 2;
        v.stage(!seen || page ? 0 : !v.built ? (far || moving || !quiet() ? 0 : 2) : !moving ? (far ? (far < 3 ? 1 : 0) : 2) : soon || (v.on && far < 3) ? 1 : 0);
      });
      feed();
    }
    // oldindagi va yonidagi sahnalar bittadan tayyorlanadi. Karusel ishlatila boshlagach, yana bir qadam naridagisi ham tayyor turadi
    const wanted = () => views.map((v, i) => [v, Math.abs(i - at)]).filter(([v, far]) => !v.drawn && far <= (used ? 2 : 1)).sort((a, b) => a[1] - b[1]).map(x => x[0])[0];
    const later = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 900 }) : f => setTimeout(f, 60);
    function feed() {
      if (busy || !near || page || moving || !wanted()) return; busy = true;
      setTimeout(() => later(() => {
        busy = false; if (moving || !near || page) return; if (!quiet()) return feed();
        const v = wanted(); if (v) v.prepare(); arrange();
      }), 120);
    }
    const watch = (margin, f) => { const cb = es => f(es[es.length - 1].isIntersecting); let io; try { io = new IntersectionObserver(cb, { root: document, rootMargin: margin }); } catch { io = new IntersectionObserver(cb, { rootMargin: margin }); } io.observe(box); };
    watch('80px', on => { seen = on; arrange(); }); watch('900px', on => { near = on; if (views) feed(); });
    return {
      label, arrange,
      flat() { width = 0; mark(); measure(); },
      show(id) { const b = box.getBoundingClientRect(); seen = b.bottom > -80 && b.top < innerHeight + 80; near = near || seen; at = Math.max(0, ids.indexOf(id)); width = 0; measure(); arrange(); },
      join(all) { views = ids.map(id => all[LOYIHA[id].stage]); arrange(); }
    };
  })();

  /* ---------- Aloqa formasi ---------- */
  // Xabar server/worker.mjs orqali Telegram botga boradi. “Yuborildi” yozuvi faqat Telegram xabarni qabul qilganda chiqadi, aks holda matn joyida
  // qoladi va uni Telegram’da ochish taklif qilinadi. Bot ulanmagan joyda (papka, boshqa hosting) tugma boshidanoq xabarni Telegram’da tayyor holda ochadi
  const contact = (() => {
    const form = $('#form'), done = $('#done'), fail = $('#fail'), send = $('#send'), via = $('#viaTg'), copied = $('#copied'), tip = $('#form > .note'), F = ['ism', 'tel', 'xabar'].map(id => $('#' + id)), [ism, tel, xabar] = F, TG = via.href, wrong = {};
    let busy = false, direct = false, why = '', note = '', last = null; const val = f => f.value.trim(), fill = (text, d) => text.replace(/\{(ism|tel)\}/g, (_, k) => d[k]);
    // 90 123 45 67, 998901234567, +998 (90) 123-45-67 → +998901234567. Raqam to‘liq bo‘lmasa bo‘sh qaytadi (server/worker.mjs da ham shunday)
    const phone = x => {
      let d = x.replace(/\D/g, '').replace(/^00/, ''); const local = !x.startsWith('+');
      if (local && d.length === 9) d = '998' + d; else if (local && d.length === 11 && d[0] === '8') d = '7' + d.slice(1);
      const need = d.startsWith('998') ? [12, 12] : d[0] === '7' ? [11, 11] : [10, 15]; return d[0] !== '0' && d.length >= need[0] && d.length <= need[1] ? '+' + d : '';
    };
    const pretty = n => n.replace(/^\+998(\d\d)(\d{3})(\d\d)(\d\d)$/, '+998 $1 $2 $3 $4'), flaw = f => !val(f) ? 'bosh_' + f.id : f === tel && !phone(val(tel)) ? 'xato_tel' : '';
    function label() {
      for (const f of F) { const k = wrong[f.id]; $(`#${f.id}X`).textContent = k ? s(k) : ''; f.setAttribute('aria-invalid', !!k); }
      form.classList.toggle('busy', busy); send.setAttribute('aria-disabled', busy); send.textContent = busy ? s('ketyapti') : t('co_send');
      form.classList.toggle('direct', direct); via.classList.toggle('alt', !direct); via.textContent = direct ? s('tg_yubor') : t('co_tg'); tip.textContent = direct ? s('tg_izoh') : t('co_note');
      fail.hidden = !why && !direct; $('p', fail).textContent = why ? s(why) : ''; copied.textContent = note ? s(note) : ''; if (last) $('p', done).textContent = fill(s('yetdi'), last); aim();
    }
    const data = () => F.some(flaw) ? null : { ism: val(ism), tel: phone(val(tel)), xabar: val(xabar) }, compose = d => fill(s('salom'), { ...d, tel: pretty(d.tel) }) + '\n\n' + d.xabar;
    function aim() { const d = data(); via.href = d ? TG + '?text=' + encodeURIComponent(compose(d)) : TG; }
    // to‘ldirilmagan birinchi maydonga o‘tkazadi; hammasi joyida bo‘lsa yozilganlarni qaytaradi
    function read() { for (const f of F) wrong[f.id] = flaw(f); const first = F.find(f => wrong[f.id]); label(); if (first) first.focus(); return data(); }
    const swap = ok => { form.hidden = ok; done.hidden = !ok; (ok ? done : xabar).focus({ preventScroll: true }); (ok ? done : form).scrollIntoView({ block: 'nearest' }); };
    form.addEventListener('submit', async e => {
      e.preventDefault(); if (busy) return; why = note = ''; const d = read(); if (!d) return; if (direct) { via.click(); return; } busy = true; label();
      const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 15000); let status = 0, r = {};
      try { const x = await fetch('api/xabar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...d, til, sahifa: $('#sahifa').value }), signal: stop.signal }); status = x.status; r = await x.json(); } catch { /* server yo‘q yoki aloqa uzildi */ }
      clearTimeout(timer); busy = false;
      if (status === 200 && r && r.ok === true) { last = { ism: d.ism, tel: pretty(d.tel).replace(/ /g, '\u00a0') }; xabar.value = ''; label(); swap(true); V.guest && V.guest.cheer(); }
      else { why = status === 429 ? 'kop_xabar' : 'ketmadi'; label(); fail.scrollIntoView({ block: 'nearest' }); }
    });
    // Enter keyingi bo‘sh maydonga o‘tkazadi
    form.addEventListener('keydown', e => { const f = e.target; if (e.key !== 'Enter' || f.tagName !== 'INPUT') return; const next = F.find(x => x !== f && !val(x)); if (next) { e.preventDefault(); next.focus(); } });
    $('#more').addEventListener('click', () => swap(false));
    tel.addEventListener('blur', () => { const n = phone(val(tel)); if (n) tel.value = pretty(n); });
    for (const f of F) for (const n of ['focus', 'input']) f.addEventListener(n, () => { V.guest && V.guest.watch(f.getBoundingClientRect()); if (n === 'input') { if (wrong[f.id]) { wrong[f.id] = ''; label(); } else aim(); } });
    via.addEventListener('click', e => { if (!read()) e.preventDefault(); });
    $('#copy').addEventListener('click', () => { const d = read(), say = k => { note = k; label(); }; if (!d) return; try { navigator.clipboard.writeText(compose(d)).then(() => say('nusxa'), () => say('nusxa_yoq')); } catch { say('nusxa_yoq'); } });
    // bot ulanganmi: sahifa birinchi marta surilganda bir marta so‘raladi, forma ko‘ringuncha javobi keladi
    addEventListener('scroll', () => { (location.protocol === 'file:' ? Promise.resolve({}) : fetch('api/xabar', { method: 'HEAD' })).then(r => r.status !== 204, () => true).then(no => { direct = no; label(); }); }, { once: true, passive: true });
    return { label };
  })();

  /* ---------- Avtoqo‘ng‘iroq: tezlashtirilgan o‘quv kuni ---------- */
  school = (() => {
    // namuna jadval: darslarning boshlanishi (yarim tundan beri o‘tgan daqiqa), har dars 45 daqiqa
    const START = [510, 560, 620, 670, 720, 770], LONG = 45, DAY = [510, 815], bells = START.flatMap(a => [a, a + LONG]), calm = matchMedia('(prefers-reduced-motion: reduce)');
    const box = $('#beDay'), list = $('ol', box), clock = $('output', box), [state, next] = $('#beNow').children, at = m => (m - DAY[0]) / (DAY[1] - DAY[0]) * 100, hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');
    const lessons = START.map((a, i) => { const b = put(el('button'), el('b'), el('span', '', hm(a))), li = put(el('li'), b); b.type = 'button'; li.style.cssText = `--a:${at(a).toFixed(3)}%;--w:${(at(a + LONG) - at(a)).toFixed(3)}%`; b.addEventListener('click', () => { now = a; strike(true); }); list.append(li); return b; });
    let now = 549, ring = 0, rest = 0, shown = '', off = 0, ctx = null, tone = null, playing = null;
    const lesson = () => START.findIndex(a => now >= a && now < a + LONG);
    function label() { const [a, b] = s('dars'); lessons.forEach((x, i) => { x.firstChild.replaceChildren(el('i', '', a), String(i + 1), el('i', '', b)); }); shown = ''; paint(); }
    function paint() {
      const i = lesson(); box.style.setProperty('--n', at(now).toFixed(2) + '%'); if (i >= 0) box.style.setProperty('--p', ((now - START[i]) / LONG * 100).toFixed(1) + '%'); const key = hm(now) + (ring > 0) + til; if (key === shown) return; shown = key;
      const to = bells.find(b => b > now); clock.textContent = hm(now); box.classList.toggle('ring', ring > 0);
      state.textContent = ring > 0 ? s('be_ring') : i >= 0 ? lessons[i].firstChild.textContent : s(to ? 'be_rest' : 'be_end'); next.textContent = s('be_next').replace('{t}', hm(to || START[0]));
      lessons.forEach((x, k) => { x.classList.toggle('past', now >= START[k] + LONG); k === i ? x.setAttribute('aria-current', 'time') : x.removeAttribute('aria-current'); });
    }
    // elektr qo‘ng‘iroq ovozi shu yerning o‘zida hisoblanadi: sekundiga 18 zarba va gumbazning olti toni
    function sound() {
      try {
        ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); const R = ctx.sampleRate, n = Math.round(R * 2.7);
        if (!tone) {
          tone = ctx.createBuffer(1, n, R); const d = tone.getChannelData(0), gap = Math.round(R / 18); let top = 0;
          for (const [f, a, long] of [[1130, .55, .5], [1705, .32, .42], [2390, .8, .34], [3260, .5, .24], [4620, .34, .15], [6350, .2, .08]]) { const c = Math.cos(6.28318 * f / R), q = Math.sin(6.28318 * f / R), k = Math.exp(-1 / (long * R)); let x = 0, y = 0; for (let i = 0; i < n; i++) { if (i % gap === 0 && i < R * 1.95) y += a * (.8 + .2 * Math.sin(i)); const z = (x * c - y * q) * k; y = (x * q + y * c) * k; x = z; d[i] += x; } }
          for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] *= Math.min(1, i / 60, (n - i) / (R * .3)) / top;
        }
        if (playing) playing.stop(); const g = ctx.createGain(); g.gain.value = .24; playing = ctx.createBufferSource(); playing.buffer = tone; playing.connect(g).connect(ctx.destination); playing.start();
      } catch { /* ovoz bo‘lmasa ham qo‘ng‘iroq ko‘rinadi */ }
    }
    // qo‘ng‘iroq faqat odam bosganda ovoz chiqaradi, jadval bo‘yicha chalinganda jim
    function strike(loud) { ring = 2.2; paint(); if (loud) sound(); if (V.be) V.be.again(); if (calm.matches) { clearTimeout(off); off = setTimeout(() => { ring = 0; paint(); if (V.be) V.be.again(); }, 2200); } }
    $('#beBtn').addEventListener('click', () => strike(true));
    return {
      label, hit: () => strike(true),
      // 3D ochilmasa ham jadval ishlaydi
      run() { setInterval(() => { if (!document.hidden) this.step(calm.matches ? 0 : .1); }, 100); },
      step(dt) {
        if (ring > 0) ring -= dt; else if (now >= DAY[1]) { if ((rest += dt) > 1.8) { rest = 0; now = DAY[0]; ring = 2.2; } } else if (dt) { const was = now, b = bells.find(x => was < x && was + dt * 2.8 >= x); now = b || was + dt * 2.8; if (b) ring = 2.2; }
        paint(); const i = lesson(); return { hhmm: hm(now), ring: ring > 0, part: i < 0 ? 0 : (now - START[i]) / LONG };
      }
    };
  })();

  /* ---------- 3D: sahifa ko‘ringandan keyin yuklanadi ---------- */
  const mark = (list, i) => list.forEach((b, j) => j === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
  function start() {
    const three = window.THREE, S = Sahna.boshla(three), hero = $('.hero');
    V.hero = S.hero($('#heroGl'), { name: $('h1', hero), park: $('.park', hero), area: $('.intro', hero), onReady: () => hero.classList.add('on') });
    hero.addEventListener('click', e => { if (!e.target.closest('a,button')) { V.hero.go(e); hero.classList.add('went'); } });
    $('#heroGl').addEventListener('keydown', e => { if (V.hero.drive(e.key, true)) e.preventDefault(); }); $('#heroGl').addEventListener('keyup', e => V.hero.drive(e.key, false));
    S.gears($('#gears'), $$('#gears span'));
    $$('[data-mini]').forEach(m => S.mini(m, m.dataset.mini, m.closest('article')));

    const to = $$('#toSteps button'); V.to = S.together($('#toGl'), i => { toStep = i; mark(to, i); caption(); }); to.forEach((b, i) => b.addEventListener('click', () => V.to.go(i)));
    const he = $('#heTag').children, heB = $('#heBtn');
    V.he = S.heat($('#heGl'), $('#heTag'), (names, c, state, on) => { he[0].textContent = L(names); he[1].textContent = c + ' °C'; he[2].textContent = L(SOZ.isi)[state]; heB.textContent = s(on ? 'kot1' : 'kot0'); });
    heB.addEventListener('click', () => V.he.toggle());
    V.be = S.bell($('#beGl'), school);
    V.su = S.sumo($('#suGl'), $$('.su-stage [data-part]'), k => { $('#suK').value = Math.round(k * 100); }); $('#suK').addEventListener('input', e => V.su.set(e.target.value / 100));

    let bye; V.no = S.noise($('#noGl'), {
      onLevel(n) { $('#noV').textContent = n; $('.now').classList.toggle('hot', n > +$('#noK').value); },
      onAlert(a, b) { $('#tgText').textContent = s('tgmsg').replace('{a}', a).replace('{b}', b); $('#tg').classList.add('show'); clearTimeout(bye); bye = setTimeout(() => $('#tg').classList.remove('show'), 4200); }
    });
    $('#noBtn').addEventListener('click', () => V.no.near()); $('#noK').addEventListener('input', e => { $('#noL').textContent = e.target.value; V.no.limit(+e.target.value); });

    const wa = $$('#waS li'); V.wa = S.waste($('#waGl'), i => wa.forEach((li, j) => li.classList.toggle('on', i === j)));
    V.se = S.sentinel($('#seGl'), $$('.se-stage [data-part]'));
    V.ed = S.course($('#edGl'), $$('#edGl p'));
    V.pr = S.printer($('#prGl'), n => { $('#prV').textContent = n; if (document.activeElement !== $('#prK')) $('#prK').value = n; }); $('#prK').addEventListener('input', e => { V.pr.set(+e.target.value); $('#prV').textContent = e.target.value; });

    S.board($('#board'), $$('.pins.l li > span'), $$('.pins.r li > span'));
    const br = $$('#brSteps button'); V.br = S.bridge($('#bridge'), i => { brStep = i; mark(br, i); $('#brCap').textContent = L(SOZ.koprik[i]); }); br.forEach((b, i) => b.addEventListener('click', () => V.br.go(i)));
    const hud = $$('#roHud output'), node = $$('#roNodes li'), num = n => (n < 0 ? '−' : '') + Math.abs(n).toFixed(2);
    V.ros = S.goals($('#roGl'), goals, { tag: $('#roTag'), clear: [$('#roState'), $('.ro-view')], onTick(d) {
      hud[0].textContent = d.near.toFixed(2); hud[1].textContent = num(d.x); hud[2].textContent = num(d.y); hud[3].textContent = Math.round(d.known); hud[4].textContent = num(d.v);
      if (d.st === ro.st && d.cur === ro.cur && ro.live) return; ro = { st: d.st, cur: d.cur, live: true }; ros();
      const busy = { plan: [0, 1, 2], go: [0, 1, 3, 4], done: [0, 1] }[d.st]; node.forEach((n, i) => n.classList.toggle('on', busy.includes(i)));
      goals.forEach((b, i) => i === d.cur ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    } });
    const over = n => { $('#roA').setAttribute('aria-pressed', !n); $('#roB').setAttribute('aria-pressed', n); V.ros.top(n); }; $('#roA').addEventListener('click', () => over(false)); $('#roB').addEventListener('click', () => over(true));
    V.guest = S.guest($('#guest'));
    V.stages = { together: V.to, heat: V.he, bell: V.be, sumo: V.su, noise: V.no, waste: V.wa, sentinel: V.se, education: V.ed, printing: V.pr };
    reel.join(V.stages); V.ready = true; if (page) draw(page);
  }
  // 3D ochilmasa: qadamlar rasm va matn bilan ishlaydi
  const plain = () => {
    root.classList.add('no3d'); reel.flat(); if (page) draw(page); school.run();
    const to = $$('#toSteps button'), br = $$('#brSteps button'), pic = $$('#toGl img');
    const chat = i => { toStep = i; mark(to, i); caption(); pic.forEach((x, k) => { x.src = `img/together/${'ab'[k]}${i + 1}.webp`; }); };
    const path = i => { brStep = i; mark(br, i); $('#brCap').textContent = L(SOZ.koprik[i]); };
    to.forEach((b, i) => b.addEventListener('click', () => chat(i)));
    br.forEach((b, i) => b.addEventListener('click', () => path(i)));
    chat(3); path(0);
  };
  function load(i = 0) {
    // internetdagi nusxa ochilmasa, sayt papkasidagi kutubxona ishlatiladi
    const src = ['https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.min.js', 'https://unpkg.com/three@0.159.0/build/three.min.js', 'js/three.min.js'][i]; if (!src) return plain();
    const x = document.createElement('script'); x.src = src; x.onerror = () => load(i + 1);
    x.onload = () => { const f = document.fonts ? Promise.race([Promise.all(['800 20px "Science Gothic"', '500 20px "Geist Mono"', '700 20px "Geist Mono"'].map(f => document.fonts.load(f, 'MQ'))), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve(); f.catch(() => 0).then(() => document.fonts && document.fonts.ready).then(() => { try { start(); } catch (e) { console.error(e); plain(); } }); };
    document.head.append(x);
  }
  const gl = (() => { try { const c = document.createElement('canvas').getContext('webgl2'); if (!c) return false; const x = c.getExtension('WEBGL_lose_context'); x && x.loseContext(); return true; } catch { return false; } })();

  speak(); route(); bar();
  if (!gl) plain(); else if (document.readyState === 'complete') load(); else addEventListener('load', () => load());
})();
