/* Matnlar: har bir kalitning uch tildagi varianti bor, tillar aralashib ketmagan. Brauzer kerak emas.  node texts.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const html = read('index.html'), box = {};
vm.runInNewContext(read('js/content.js') + ';o.M = MATN; o.S = SOZ; o.L = LOYIHA;', { o: box });
const { M, S, L } = box, CYR = /[а-яё]/i;
let failed = 0; const ok = (name, list) => { if (list.length) failed++; console.log(`  ${list.length ? 'FAIL' : 'ok  '} ${name}${list.length ? '  ' + JSON.stringify(list) : ''}`); };

const keys = [...new Set([...html.matchAll(/data-t="([^"]+)"/g)].map(m => m[1]))];
ok(`index.html dagi ${keys.length} ta kalitning tarjimasi bor`, keys.filter(k => !M[k]));
ok('ortiqcha tarjima yo‘q', Object.keys(M).filter(k => !keys.includes(k)));
ok('MATN: ruscha va inglizcha to‘liq', Object.entries(M).filter(([, v]) => v.length !== 2 || v.some(x => !x)).map(x => x[0]));
ok('MATN: inglizcha o‘rnida ruscha matn yo‘q', Object.entries(M).filter(([, v]) => CYR.test(v[1])).map(x => x[0]));

// SOZ va LOYIHA: [o‘zbekcha, ruscha, inglizcha]. Bitta yozuvli ro‘yxat (masalan, ['Arduino Nano']) hamma tilda bir xil
const short = [], mixed = [];
const walk = (o, at) => {
  if (Array.isArray(o) && o.length && o.every(x => typeof x === 'string')) {
    if (/\.(tex|img)$/.test(at) || /swatch/.test(at)) return;
    if (o.length === 2 || o.length > 3) short.push(at);
    if (o.length === 3 && (CYR.test(o[0]) || CYR.test(o[2]) || (o[1] && !CYR.test(o[1])))) mixed.push(at + ': ' + o[1]);
  } else if (o && typeof o === 'object') for (const k in o) walk(o[k], at + '.' + k);
};
// isi: har bir til uchun uchta holat, shuning uchun tuzilishi boshqacha
const { isi, dars, ...rest } = S; walk(rest, 'SOZ'); walk(L, 'LOYIHA');
ok('SOZ, LOYIHA: uch til to‘liq', short); ok('SOZ, LOYIHA: tillar o‘z o‘rnida', mixed);
ok('isi va dars: uch til', [isi, dars].filter(x => x.length !== 3));

const ids = Object.keys(L);
ok(`${ids.length} ta loyihaning matni, holati va sahnasi bor`, ids.filter(id => !M[L[id].d] || !M[L[id].holat] || !html.includes(`data-stage="${L[id].stage}"`) || !html.includes(`href="#${id}"`)));
ok('uzun tire (—) ishlatilmagan', ['index.html', 'js/content.js'].filter(f => read(f).replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, '').includes('—')));
console.log(`== texts: ${failed ? failed + ' ta xato' : 'hammasi joyida'}`); process.exitCode = failed ? 1 : 0;
