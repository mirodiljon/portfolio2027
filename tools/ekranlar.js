// img/together/ dagi rasmlardan js/ekranlar.js ni yasaydi. Ekran rasmini almashtirgandan keyin bir marta ishga tushiring:
// node tools/ekranlar.js
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'img/together'), OUT = path.join(ROOT, 'js/ekranlar.js');
const list = fs.readdirSync(DIR).filter(f => f.endsWith('.webp')).sort().map(f => `  ${path.basename(f, '.webp')}: 'data:image/webp;base64,${fs.readFileSync(path.join(DIR, f)).toString('base64')}'`);
fs.writeFileSync(OUT, `/* img/together/ rasmlarining nusxasi. Faqat sayt papkadan (file:) ochilganda ishlatiladi. */\nwindow.EKRAN = {\n${list.join(',\n')}\n};\n`);
console.log(`js/ekranlar.js: ${list.length} ta rasm`);
