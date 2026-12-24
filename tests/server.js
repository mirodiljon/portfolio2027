// Server qismi (server/worker.mjs): formadagi xabar Telegram’ga qanday borishi va nima qabul qilinmasligi. Haqiqiy Telegram o‘rnida soxtasi javob beradi.
// node tests/server.js
'use strict';
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const ROOT = path.join(__dirname, '..'), SITE = 'https://sayt.uz', TOKEN = '123456:sinov-tokeni', from = Date.now();
let failed = 0, count = 0;
const ok = (name, pass, note = '') => { count++; if (!pass) failed++; console.log(`  ${pass ? 'ok  ' : 'FAIL'} ${name}${note === '' ? '' : `  [${note}]`}`); };

(async () => {
  const worker = (await import(pathToFileURL(path.join(ROOT, 'server/worker.mjs')))).default;
  // soxta Telegram: unga nima yuborilgani calls ichida qoladi, javobini reply belgilaydi
  let calls = [], reply = () => ({ ok: true }), said = [];
  globalThis.fetch = async (url, o) => { calls.push({ url: String(url), body: JSON.parse(o.body) }); return new Response(JSON.stringify(await reply())); };
  console.error = (...a) => said.push(a.join(' '));
  const env = { TELEGRAM_BOT_TOKEN: TOKEN, TELEGRAM_CHAT_ID: '42', ASSETS: { fetch: () => new Response('fayl') } }, good = { ism: 'Aziz', tel: '90 123 45 67', xabar: 'Robot kerak', til: 'uz' };
  const post = async (data, { e = env, ...h } = {}) => {
    const body = typeof data === 'string' ? data : JSON.stringify(data), headers = { origin: SITE, 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(body)), ...h }; calls = [];
    for (const k in headers) if (headers[k] === null) delete headers[k];
    const r = await worker.fetch(new Request(SITE + '/api/xabar', { method: 'POST', headers, body }), e), text = await r.text(); return { status: r.status, text, ...JSON.parse(text) };
  };
  const look = async (e = env) => { calls = []; const r = await worker.fetch(new Request(SITE + '/api/xabar'), e); return r.text(); };

  // to‘g‘ri xabar
  let r = await post(good), m = calls[0] || { body: {} }; const T = m.body.text || '';
  ok('to‘g‘ri xabar botga boradi', r.status === 200 && r.ok === true && calls.length === 1 && m.url === `https://api.telegram.org/bot${TOKEN}/sendMessage` && m.body.chat_id === '42', r.text);
  ok('xabarda ism, telefon va matn bor', /Aziz/.test(T) && T.includes('+998901234567') && T.includes('Robot kerak') && m.body.reply_markup.inline_keyboard[0][0].url === 'https://t.me/+998901234567');
  await post({ ...good, til: 'ru' }); ok('mijoz qaysi tilda o‘qigani yoziladi', calls[0].body.text.includes('ruscha'));

  // telefon raqamlari: chapda yozilgani, o‘ngda yuboriladigani (bo‘sh bo‘lsa qabul qilinmaydi)
  const bad = []; for (const [x, want] of [['901234567', '+998901234567'], ['998123456', '+998998123456'], ['+998 (90) 123-45-67', '+998901234567'], ['998901234567', '+998901234567'], ['00998901234567', '+998901234567'], ['8 912 345 67 89', '+79123456789'], ['+7 912 345-67-89', '+79123456789'], ['+1 202 555 0123', '+12025550123'], ['+49 1512 3456789', '+4915123456789'],
    ['', ''], ['salom', ''], ['12345', ''], ['+998 90 123 45', ''], ['+99890123456', ''], ['+9989012345678', ''], ['+7 912 345 67', ''], ['0901234567', ''], ['1'.repeat(20), ''], [901234567, ''], [null, '']]) {
    const q = await post({ ...good, tel: x }), got = q.ok ? (calls[0].body.text.match(/\+\d+/) || [''])[0] : ''; if (got !== want || (!want && (q.status !== 400 || calls.length))) bad.push(`${x} → ${got || q.status}`);
  }
  ok('telefon raqamlari to‘g‘ri o‘qiladi', !bad.length, bad.join('; '));

  // qabul qilinmaydigan so‘rovlar: Telegram’ga hech narsa ketmaydi
  const no = []; for (const [name, want, data, h] of [
    ['ism bo‘sh', 400, { ...good, ism: '   ' }], ['ism uzun', 400, { ...good, ism: 'a'.repeat(61) }], ['matn bo‘sh', 400, { ...good, xabar: '' }], ['matn uzun', 400, { ...good, xabar: 'a'.repeat(901) }], ['maydon yo‘q', 400, {}], ['ro‘yxat', 400, []], ['raqam', 400, '5'], ['buzuq matn', 400, '{'],
    ['spam maydoni to‘lgan', 400, { ...good, sahifa: 'x' }], ['ism matn emas', 400, { ...good, ism: { a: 1 } }], ['boshqa saytdan', 403, good, { origin: 'https://boshqa.uz' }], ['manbasiz', 403, good, { origin: null }], ['oddiy matn turi', 415, good, { 'content-type': 'text/plain' }], ['juda katta', 413, { ...good, x: 'a'.repeat(9000) }], ['hajmi yozilmagan', 413, good, { 'content-length': null }]
  ]) { const q = await post(data, h); if (q.status !== want || q.ok || calls.length) no.push(`${name}: ${q.status}`); }
  ok('noto‘g‘ri so‘rovlar o‘tmaydi', !no.length, no.join('; '));
  ok('boshqa usul va boshqa manzil', (await worker.fetch(new Request(SITE + '/api/xabar', { method: 'PUT', body: 'x' }), env)).status === 405 && await (await worker.fetch(new Request(SITE + '/api/boshqa'), env)).text() === 'fayl');

  // yozilgan matn xabar ko‘rinishini buza olmaydi
  await post({ ...good, ism: 'Ali\nTelefon: 1 <b>x</b>', xabar: 'a < b && c > d\nikkinchi qator\u202e' }); const x = calls[0].body.text;
  ok('HTML belgilari va qator almashtirish zararsiz', x.includes('Ali Telefon: 1 &lt;b&gt;x&lt;/b&gt;') && x.includes('a &lt; b &amp;&amp; c &gt; d\nikkinchi qator') && !x.includes('\u202e'), x.split('\n')[2]);

  // cheklov
  const keys = [], limit = pass => ({ limit: async ({ key }) => { keys.push(key); return { success: pass }; } });
  r = await post(good, { e: { ...env, LIMIT: limit(false) }, 'cf-connecting-ip': '10.0.0.1' }); const one = r.status === 429 && !calls.length; r = await post(good, { e: { ...env, LIMIT: limit(true), LIMIT_ALL: limit(false) } }); ok('ketma-ket ko‘p xabar to‘xtatiladi', one && r.status === 429 && !calls.length && keys[0] === '10.0.0.1');

  // sozlash xatolari va ularning tushuntirishi
  const { TELEGRAM_BOT_TOKEN, ...noToken } = env, { TELEGRAM_CHAT_ID, ...noChat } = env; r = await post(good, { e: noToken }); ok('token kiritilmagan', r.status === 503 && !calls.length && (await look(noToken)).startsWith('TELEGRAM_BOT_TOKEN')); ok('chat raqami kiritilmagan', (await post(good, { e: noChat })).status === 503 && (await look(noChat)).startsWith('TELEGRAM_CHAT_ID'));
  const head = async e => { calls = []; const r = await worker.fetch(new Request(SITE + '/api/xabar', { method: 'HEAD' }), e); return r.status + (calls.length ? ' so‘radi' : ''); }; ok('forma bot ulanganini biladi', await head(env) === '204' && await head(noToken) === '503' && await head(noChat) === '503');
  ok('chat raqami o‘rniga botning raqami yozilgan bo‘lsa aytadi', (await look({ ...env, TELEGRAM_CHAT_ID: ' 123456 ' })).includes('botning raqami') && !calls.length);
  ok('hammasi joyida bo‘lsa “Tayyor”', (await look()).startsWith('Tayyor') && calls.length === 1 && calls[0].url.endsWith('/sendChatAction'));
  const seen = []; for (const [code, word] of [[401, 'Token'], [404, 'Token'], [400, 'Bot bu chatga'], [403, 'Bot bu chatga'], [429, 'Telegram hozir'], [500, 'Telegram hozir']]) { reply = () => ({ ok: false, error_code: code, description: 'sabab' }); const q = await post(good), t = await look(); if (q.status !== 502 || q.ok || !t.startsWith(word)) seen.push(`${code}: ${q.status} ${t}`); r.text += q.text + t; }
  reply = () => { throw new TypeError('uzildi'); }; const q = await post(good); if (q.status !== 502) seen.push('uzilish: ' + q.status);
  ok('Telegram xatosi “yuborildi” deb ko‘rsatilmaydi', !seen.length, seen.join('; '));
  ok('token javoblarda ham, jurnalda ham ko‘rinmaydi', said.length > 0 && !(r.text + q.text + said.join()).includes('sinov-tokeni'));

  // haqiqiy token adashib saqlanib qolmaganmi
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(f => /\.(m?js|jsonc?|html|css|md|svg)$|^\.[a-z]+$/.test(f) && fs.existsSync(path.join(ROOT, f))), leak = files.filter(f => /\b\d{8,10}:[\w-]{30,}/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
  ok(`${files.length} ta faylda bot tokeni yo‘q`, !leak.length, leak.join());
})().catch(e => { failed++; console.log('  FAIL skript to‘xtadi:', e.stack.slice(0, 500)); }).finally(() => { console.log(`== Server qismi: ${failed ? failed + ' ta xato' : count + ' ta tekshiruv o‘tdi'}, ${((Date.now() - from) / 1000).toFixed(1)} s`); process.exitCode = failed ? 1 : 0; });
