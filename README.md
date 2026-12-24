# Mirodil Qosimov portfoliosi

Robototexnika, elektronika va dasturiy loyihalar portfoliosi: uch tilda (UZ, RU, EN), yorug‘ va tungi rejimda, interaktiv 3D modellar bilan.

Saytni ochish uchun `index.html` faylini ikki marta bosing. Hech narsa o‘rnatish shart emas.
Internet bo‘lmasa ham ishlaydi, faqat shriftlar oddiyroq ko‘rinadi va aloqa formasi xabar yubora olmaydi.

## Papkada nima bor

| Fayl | Vazifasi |
| --- | --- |
| `index.html` | bosh sahifa va barcha o‘zbekcha matnlar |
| `js/content.js` | ruscha va inglizcha tarjimalar, loyiha sahifalarining matni |
| `js/app.js` | til, yorug‘ va tungi rejim, menyu, loyihalar karuseli, aloqa formasi, avtoqo‘ng‘iroq jadvali |
| `js/scenes.js` | barcha 3D modellar va animatsiyalar |
| `css/style.css` | ranglar, shriftlar, joylashuv |
| `img/` | rasmlar |
| `server/worker.mjs` | formadagi xabarni Telegram botga uzatadigan server qismi |
| `wrangler.jsonc`, `.assetsignore` | Cloudflare sozlamasi va internetga chiqadigan fayllar ro‘yxati |
| `js/three.min.js` | 3D kutubxona: three.js 0.159, MIT litsenziyasi |
| `js/ekranlar.js` | Together ekranlarining nusxasi, sayt papkadan ochilganda kerak bo‘ladi |
| `tests/`, `tools/` | sinovlar va yordamchi skriptlar, saytning ishlashiga kerak emas |
| `REJA.md` | qolgan ishlar rejasi |

## Ko‘p kerak bo‘ladigan o‘zgarishlar

- **Loyiha holati** (masalan, “Ishlab chiqilmoqda”): `index.html` da `data-t="st_bell"` kabi qator, tarjimasi `js/content.js` da `st_bell`.
- **Loyihalar tartibi**: `index.html` da `id="reel"` ro‘yxatidagi `<li>` larni, `js/content.js` da `LOYIHA` ichidagi yozuvlarni bir xil tartibda joylang. Birinchi turgani karuselda birinchi ko‘rinadi.
- **Yangi loyiha**: xuddi shu ikki joyga bittadan yozuv qo‘shing. `<li>` ning ichida matn va 3D maydon (`data-stage`), `LOYIHA` da holati, texnologiyalari va sahifasining matni turadi. 3D modeli `js/scenes.js` da yoziladi va `js/app.js` dagi `V.stages` ro‘yxatiga qo‘shiladi.
- **Together ekranlarini almashtirish**: yangi rasmni `img/together/` ga eski nomi bilan qo‘ying, so‘ng `node tools/ekranlar.js` ni ishga tushiring.
- **Avtoqo‘ng‘iroqdagi dars vaqtlari**: `js/app.js` da `START` (yarim tundan boshlab daqiqada) va `LONG` (dars uzunligi).
- **Ijtimoiy tarmoqlar**: `index.html` da `id="social"` ro‘yxati, havola va nom shu yerda. Belgilarning tungi (`-tun`) va yorug‘ (`-kun`) rejimdagi rasmlari `img/tarmoq/` da, ularni `tools/belgilar.py` chizadi.
- **Aloqa formasi**: maydonlari `index.html` da (`id="form"`), botga boradigan xabarning ko‘rinishi va cheklovlar `server/worker.mjs` da.
- **Ranglar**: `css/style.css` ning boshida. Tungi rejimniki `:root` da, yorug‘ rejimniki `:root[data-mode=light]` da.
- **Istalgan matn**: o‘zbekchasi `index.html` da, `data-t="kalit"` bilan belgilangan. Ruscha va inglizchasi `js/content.js` da, xuddi shu kalit ostida.

## Sinovlar

Kodni o‘zgartirgandan keyin tekshirish uchun Node.js va Playwright kerak:

```
npm install playwright && npx playwright install chromium
node tests/all.js          # tezkor: matn, server qismi, joylashuv, kontrast, tugmalar
node tests/all.js toliq    # to‘liq: 3D sahnalar, karusel, yorliqlar, uch til
```

`npm install` yaratadigan `node_modules/` va `package.json` fayllarini saytga yuklash shart emas.

## Internetga joylash

Sayt Cloudflare Workers’da bepul ishlaydi. Bir marta sozlanadi, keyin `main` ga tushgan har bir o‘zgarish saytga o‘zi chiqadi.

### 1. Bot

1. Telegram’da [@mdev_roBot](https://t.me/mdev_roBot) ni ochib, **Start** ni bosing. Bot faqat Start bosgan odamga yoza oladi.
2. Tokenni [@BotFather](https://t.me/BotFather) dan oling: `/mybots`, botni tanlang, **API Token**. Token chatda yoki faylda ko‘rinib qolgan bo‘lsa, shu yerda **Revoke current token** ni bosing: eskisi ishlamay qoladi, yangisi beriladi. Bot boshqa joyga ham ulangan bo‘lsa (masalan, [Livegram](https://t.me/LivegramBot)’ga), token yangilanganda u yerdagi ulanish uziladi, yangi tokenni u yerga ham kiriting.
3. Telegram hisobingizning raqamini bilib oling. Uni, masalan, [@userinfobot](https://t.me/userinfobot) ko‘rsatadi (`Id` qatori).

### 2. Cloudflare

1. [dash.cloudflare.com](https://dash.cloudflare.com) da hisob oching.
2. **Workers & Pages → Create application → GitHub** ni bosing, GitHub’ga ruxsat bering va `portfolio2027` repozitoriysini tanlang. Loyiha nomi `portfolio2027` bo‘lib qolsin, boshqa sozlamalarga tegmasdan **Save and Deploy** ni bosing. Sayt `https://portfolio2027.<hisobingiz>.workers.dev` manzilida ochiladi.
3. Shu loyihada **Settings → Variables and Secrets → Add** ni bosing. Turi **Secret** bo‘lgan ikkita qiymat kiriting, so‘ng **Deploy** ni bosing:

   | Nomi | Qiymati |
   | --- | --- |
   | `TELEGRAM_BOT_TOKEN` | @BotFather bergan token |
   | `TELEGRAM_CHAT_ID` | Telegram hisobingizning raqami |

4. Sayt manzilining oxiriga `/api/xabar` qo‘shib oching. “Tayyor: formadagi xabarlar Telegram’ga boradi” deb chiqsa, forma ulangan. Aks holda nima yetishmayotgani yozilgan bo‘ladi.

Token va hisob raqamini repozitoriydagi fayllarga yozmang: ularning joyi faqat Cloudflare’da.

**Sayt Cloudflare hisobingizda allaqachon tursa** (masalan, vaqtinchalik hisobdan o‘tkazib olingan bo‘lsa), uni qaytadan yaratmang, faqat GitHub’ni ulang:

1. **Workers & Pages → portfolio2027 → Settings → Builds → Connect** ni bosing.
2. GitHub’ga ruxsat bering (faqat shu repozitoriyga berish kifoya), `portfolio2027` repozitoriysini va `main` tarmog‘ini tanlang. Boshqa sozlamalarga tegmang.

Shundan keyin `main` ga tushgan har bir o‘zgarish saytga o‘zi chiqadi. Token va hisob raqami joyida qoladi, ularni qayta kiritish shart emas.

Manzildagi `<hisobingiz>` qismini **Workers & Pages** sahifasida, **Your subdomain** yonidagi **Change** orqali o‘zgartirsa bo‘ladi.

### 3. Domen

Domen Cloudflare’ga ulangan bo‘lsa, shu loyihada **Settings → Domains & Routes → Add → Custom Domain** orqali qo‘shiladi. Keyin `index.html` dagi `og:image` manzilini to‘liq yozing: `https://domeningiz/img/og.jpg`.

### Boshqa hosting

`index.html`, `css/`, `js/` va `img/` ni istalgan hostingga yuklasangiz ham sayt ishlaydi, yig‘ish bosqichi yo‘q. Faqat forma botga ulanmaydi: uning tugmasi “Telegram orqali yuborish” bo‘lib turadi va mijoz yozgan xabarni Telegram’da tayyor holda ochadi. Claude havolasida ham shunday.
