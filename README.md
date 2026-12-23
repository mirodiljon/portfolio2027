# Mirodil Qosimov portfoliosi

Robototexnika, elektronika va dasturiy loyihalar portfoliosi: uch tilda (UZ, RU, EN), yorug‘ va tungi rejimda, interaktiv 3D modellar bilan.

Saytni ochish uchun `index.html` faylini ikki marta bosing. Hech narsa o‘rnatish shart emas.
Internet bo‘lmasa ham ishlaydi, faqat shriftlar oddiyroq ko‘rinadi.

## Papkada nima bor

| Fayl | Vazifasi |
| --- | --- |
| `index.html` | bosh sahifa va barcha o‘zbekcha matnlar |
| `js/content.js` | ruscha va inglizcha tarjimalar, loyiha sahifalarining matni |
| `js/app.js` | til, yorug‘ va tungi rejim, menyu, aloqa formasi, avtoqo‘ng‘iroq jadvali |
| `js/scenes.js` | barcha 3D modellar va animatsiyalar |
| `css/style.css` | ranglar, shriftlar, joylashuv |
| `img/` | rasmlar |
| `js/three.min.js` | 3D kutubxona: three.js 0.159, MIT litsenziyasi |
| `js/ekranlar.js` | Together ekranlarining nusxasi, sayt papkadan ochilganda kerak bo‘ladi |

## Ko‘p kerak bo‘ladigan o‘zgarishlar

- **Loyiha holati** (masalan, “Ishlab chiqilmoqda”): `index.html` da `data-t="st_bell"` kabi qator, tarjimasi `js/content.js` da `st_bell`.
- **Avtoqo‘ng‘iroqdagi dars vaqtlari**: `js/app.js` da `START` (yarim tundan boshlab daqiqada) va `LONG` (dars uzunligi).
- **Istalgan matn**: o‘zbekchasi `index.html` da, `data-t="kalit"` bilan belgilangan. Ruscha va inglizchasi `js/content.js` da, xuddi shu kalit ostida.

## Internetga joylash

Bu oddiy statik sayt: papkadagi fayllarni istalgan hostingga yuklash kifoya, yig‘ish bosqichi yo‘q.
GitHub Pages’dan foydalansangiz, bepul rejada repozitoriy ochiq (public) bo‘lishi kerak.
Domen olgach, `index.html` dagi `og:image` manzilini to‘liq yozing: `https://domeningiz/img/og.jpg`.
