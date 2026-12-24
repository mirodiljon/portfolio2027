// Hamma sinovlar. Tezkor (3D’siz, yarim daqiqacha):  node tests/all.js     To‘liq (bir necha daqiqa):  node tests/all.js toliq
'use strict';
const { spawn } = require('child_process'), path = require('path');
const quick = ['texts.js', 'server.js', 'layout.js', 'contrast.js', 'clicks.js form', 'clicks.js nav', 'clicks.js phone', 'carousel.js flat', 'modes.js nogl', 'modes.js nolib'];
const rest = [...['desktop', 'turn', 'touch', 'keys', 'page', 'calm'].map(x => 'carousel.js ' + x), ...['stages', 'noise', 'heat', 'heatphone', 'bell', 'bridge', 'robot'].map(x => 'clicks.js ' + x), ...['loop', 'calm', 'file', 'offline'].map(x => 'modes.js ' + x),
  ...['uz', 'ru', 'en'].flatMap(l => ['gears,heat,ros', 'sumo 390,1024,1440', 'sumo 360,1200,1920', 'sentinel,education'].map(x => `labels.js ${l} ${x}`))];
const jobs = process.argv[2] === 'toliq' ? [...quick, ...rest] : quick; let bad = 0, left = jobs.length;
function next() {
  const job = jobs.shift(); if (!job) return; const [file, ...args] = job.split(' '), p = spawn(process.execPath, [path.join(__dirname, file), ...args]); let out = '';
  for (const s of [p.stdout, p.stderr]) s.on('data', d => { out += d; });
  p.on('close', code => { if (code) bad++; console.log(code ? `XATO  ${job}\n${out}` : `ok    ${job}`); if (!--left) { console.log(bad ? `== ${bad} ta sinov o‘tmadi` : '== hamma sinov o‘tdi'); process.exitCode = bad ? 1 : 0; } else next(); });
}
for (let i = 0; i < 3; i++) next(); // bir vaqtda uchta brauzer
