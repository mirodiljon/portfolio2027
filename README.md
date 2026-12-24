# Mirodil Qosimov portfoliosi

Robototexnika, elektronika va dasturiy loyihalar portfoliosi: uch tilda (UZ, RU, EN), yorug‘ va tungi rejimda, interaktiv 3D modellar bilan.

Saytni ochish uchun `index.html` faylini ikki marta bosing. Hech narsa o‘rnatish shart emas.
Internet bo‘lmasa ham ishlaydi, faqat shriftlar oddiyroq ko‘rinadi.

## Papkada nima bor

| Fayl | Vazifasi |
| --- | --- |
| `index.html` | bosh sahifa va barcha o‘zbekcha matnlar |
| `js/content.js` | ruscha va inglizcha tarjimalar, loyiha sahifalarining matni |
| `js/app.js` | til, yorug‘ va tungi rejim, menyu, loyihalar karuseli, aloqa formasi, avtoqo‘ng‘iroq jadvali |
| `js/scenes.js` | barcha 3D modellar va animatsiyalar |
| `css/style.css` | ranglar, shriftlar, joylashuv |
| `img/` | rasmlar |
| `js/three.min.js` | 3D kutubxona: three.js 0.159, MIT litsenziyasi |
| `js/ekranlar.js` | Together ekranlarining nusxasi, sayt papkadan ochilganda kerak bo‘ladi |
| `tests/`, `tools/` | sinovlar va yordamchi skript, saytning ishlashiga kerak emas |
| `REJA.md` | qolgan ishlar rejasi |

## Ko‘p kerak bo‘ladigan o‘zgarishlar

- **Loyiha holati** (masalan, “Ishlab chiqilmoqda”): `index.html` da `data-t="st_bell"` kabi qator, tarjimasi `js/content.js` da `st_bell`.
- **Loyihalar tartibi**: `index.html` da `id="reel"` ro‘yxatidagi `<li>` larni, `js/content.js` da `LOYIHA` ichidagi yozuvlarni bir xil tartibda joylang. Birinchi turgani karuselda birinchi ko‘rinadi.
- **Yangi loyiha**: xuddi shu ikki joyga bittadan yozuv qo‘shing. `<li>` ning ichida matn va 3D maydon (`data-stage`), `LOYIHA` da holati, texnologiyalari va sahifasining matni turadi. 3D modeli `js/scenes.js` da yoziladi va `js/app.js` dagi `V.stages` ro‘yxatiga qo‘shiladi.
- **Together ekranlarini almashtirish**: yangi rasmni `img/together/` ga eski nomi bilan qo‘ying, so‘ng `node tools/ekranlar.js` ni ishga tushiring.
- **Avtoqo‘ng‘iroqdagi dars vaqtlari**: `js/app.js` da `START` (yarim tundan boshlab daqiqada) va `LONG` (dars uzunligi).
- **Istalgan matn**: o‘zbekchasi `index.html` da, `data-t="kalit"` bilan belgilangan. Ruscha va inglizchasi `js/content.js` da, xuddi shu kalit ostida.

## Sinovlar

Kodni o‘zgartirgandan keyin tekshirish uchun Node.js va Playwright kerak:

```
npm install playwright && npx playwright install chromium
node tests/all.js          # tezkor: matn, joylashuv, kontrast, tugmalar
node tests/all.js toliq    # to‘liq: 3D sahnalar, karusel, yorliqlar, uch til
```

`npm install` yaratadigan `node_modules/` va `package.json` fayllarini saytga yuklash shart emas.

## Internetga joylash

Bu oddiy statik sayt: papkadagi fayllarni istalgan hostingga yuklash kifoya, yig‘ish bosqichi yo‘q.
GitHub Pages’dan foydalansangiz, bepul rejada repozitoriy ochiq (public) bo‘lishi kerak.
Domen olgach, `index.html` dagi `og:image` manzilini to‘liq yozing: `https://domeningiz/img/og.jpg`.
