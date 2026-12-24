/*
  Cloudflare’da ishlaydigan server qismi. Sayt fayllarini Cloudflare o‘zi beradi, bu kod faqat aloqa formasi uchun:
    POST /api/xabar   formadagi ism, telefon va loyiha haqidagi matnni Telegram bot orqali sayt egasiga yuboradi
    GET  /api/xabar   bot to‘g‘ri ulanganini tekshiradi, javobini brauzerda o‘qish mumkin
    HEAD /api/xabar   forma shu orqali bot ulanganini biladi (204), ulanmagan bo‘lsa xabarni Telegram’da ochishga o‘tadi

  Bot tokeni va chat raqami bu faylga YOZILMAYDI. Ular Cloudflare’da, Settings → Variables and Secrets bo‘limida turadi:
    TELEGRAM_BOT_TOKEN   @BotFather bergan token
    TELEGRAM_CHAT_ID     xabar boradigan Telegram hisobining raqami
*/
const PATH = '/api/xabar', MAX = { ism: 60, xabar: 900, body: 8000 };
const LANGS = { uz: 'o‘zbekcha', ru: 'ruscha', en: 'inglizcha' };

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== PATH) return env.ASSETS.fetch(request);
    if (request.method === 'GET') return say(await check(request, env));
    if (request.method === 'HEAD') return new Response(null, { status: env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID ? 204 : 503, headers: HEAD });
    if (request.method !== 'POST') return json(405, 'usul');
    return send(request, env);
  }
};

/* ---------- Formadan kelgan xabar ---------- */
async function send(request, env) {
  // faqat shu saytning o‘z sahifasidan kelgan so‘rov qabul qilinadi
  const from = request.headers.get('origin') || '', size = Number(request.headers.get('content-length'));
  if (from !== new URL(request.url).origin) return json(403, 'manba');
  if (!/^application\/json\b/i.test(request.headers.get('content-type') || '')) return json(415, 'tur');
  if (!(size > 0 && size <= MAX.body)) return json(413, 'hajm');

  let data; try { data = await request.json(); } catch { data = null; }
  if (!data || typeof data !== 'object') return json(400, 'matn');
  const ism = clean(data.ism).replace(/\s+/g, ' '), tel = phone(data.tel), xabar = clean(data.xabar);
  // “sahifa” ko‘rinmaydigan maydon: uni faqat spam dasturlar to‘ldiradi
  if (!ism || !tel || !xabar || ism.length > MAX.ism || xabar.length > MAX.xabar || data.sahifa) return json(400, 'maydon');
  if (await crowded(request, env)) return json(429, 'kop');
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return json(503, 'sozlanmagan');

  const reply = await telegram(env, 'sendMessage', {
    text: [
      '<b>Saytdan yangi xabar</b>', '',
      `<b>Ism:</b> ${safe(ism)}`, `<b>Telefon:</b> ${tel}`, `<b>Sayt tili:</b> ${LANGS[data.til] || LANGS.uz}`, '',
      '<b>Loyiha haqida:</b>', safe(xabar)
    ].join('\n'),
    parse_mode: 'HTML', link_preview_options: { is_disabled: true },
    // raqam egasi Telegram’da bo‘lsa, tugma u bilan suhbatni ochadi
    reply_markup: { inline_keyboard: [[{ text: 'Telegram’da yozish', url: `https://t.me/${tel}` }]] }
  });
  if (reply.ok) return json(200);
  console.error('Telegram xabarni olmadi:', reply.error_code, reply.description);
  return json(502, 'telegram');
}

/* ---------- Sozlashni tekshirish: https://sayt-manzili/api/xabar ---------- */
async function check(request, env) {
  if (!env.TELEGRAM_BOT_TOKEN) return 'TELEGRAM_BOT_TOKEN kiritilmagan.';
  if (!env.TELEGRAM_CHAT_ID) return 'TELEGRAM_CHAT_ID kiritilmagan.';
  // token botning raqami bilan boshlanadi. Shu raqam kiritilsa Telegram “yozmoqda…” belgisini qabul qiladi, xabarni esa yo‘q
  if (env.TELEGRAM_CHAT_ID.trim() === env.TELEGRAM_BOT_TOKEN.trim().split(':')[0]) return 'TELEGRAM_CHAT_ID ga botning raqami yozilgan. O‘z Telegram hisobingizning raqamini kiriting.';
  if (await crowded(request, env)) return 'Juda ko‘p urinish. Bir daqiqadan keyin qayta oching.';
  // “yozmoqda…” belgisi: xabar yubormasdan, bot shu chatga yoza olishini ko‘rsatadi
  const reply = await telegram(env, 'sendChatAction', { action: 'typing' });
  if (reply.ok) return 'Tayyor: formadagi xabarlar Telegram’ga boradi.';
  if ([401, 404].includes(reply.error_code)) return 'Token noto‘g‘ri yoki bekor qilingan.';
  if ([400, 403].includes(reply.error_code)) return 'Bot bu chatga yoza olmayapti: botda Start bosilmagan yoki TELEGRAM_CHAT_ID noto‘g‘ri.';
  return 'Telegram hozir javob bermadi. Keyinroq qayta oching.';
}

/* ---------- Yordamchilar ---------- */
const HEAD = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const json = (status, xato) => new Response(JSON.stringify(xato ? { ok: false, xato } : { ok: true }), { status, headers: { ...HEAD, 'content-type': 'application/json;charset=utf-8' } });
const say = text => new Response(text + '\n', { headers: { ...HEAD, 'content-type': 'text/plain;charset=utf-8' } });

// boshqaruv belgilari va yozuv yo‘nalishini o‘zgartiradigan ko‘rinmas belgilar olib tashlanadi
const clean = x => typeof x === 'string' ? x.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, ' ').trim() : '';
const safe = x => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// 90 123 45 67, 998901234567, +998 (90) 123-45-67 → +998901234567. Raqam to‘liq bo‘lmasa bo‘sh qaytadi (js/app.js da ham shunday)
function phone(x) {
  if (typeof x !== 'string' || x.length > 40) return '';
  let d = x.replace(/\D/g, '').replace(/^00/, ''); const local = !x.trim().startsWith('+');
  if (local && d.length === 9) d = '998' + d; else if (local && d.length === 11 && d[0] === '8') d = '7' + d.slice(1);
  const need = d.startsWith('998') ? [12, 12] : d[0] === '7' ? [11, 11] : [10, 15];
  return d[0] !== '0' && d.length >= need[0] && d.length <= need[1] ? '+' + d : '';
}

// bitta manzildan daqiqasiga 5 ta, hammasi bo‘lib 30 ta: telefoningizga xabar yog‘ilib ketmasin (wrangler.jsonc dagi ratelimits)
async function crowded(request, env) {
  for (const [box, key] of [[env.LIMIT, request.headers.get('cf-connecting-ip') || 'x'], [env.LIMIT_ALL, 'hamma']]) if (box && !(await box.limit({ key })).success) return true;
  return false;
}

async function telegram(env, method, body) {
  try {
    const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN.trim()}/${method}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(8000),
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID.trim(), ...body })
    });
    return await r.json();
  } catch (e) { return { ok: false, error_code: 0, description: e.name }; }
}
