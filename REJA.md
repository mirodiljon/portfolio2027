# Qolgan ishlar

Bu yerda boshlanmagan, to‘xtatib turilgan yoki sizning qadamingizni kutayotgan ishlar yozilgan.

## Formani botga ulash

Kod tayyor va haqiqiy bot bilan sinalgan: sinov xabari Telegram’ga yetib bordi. 2026-yil 24-dekabrda sayt Cloudflare’ning vaqtinchalik hisobiga joylandi, server haqiqiy manzilda “Tayyor” deb javob berdi. Qolgani:

- Saytni o‘z Cloudflare hisobingizga o‘tkazish va unga GitHub’ni ulash (README dagi “Internetga joylash” bo‘limi).
- Formani haqiqiy manzildan sinash.
- Manzil aniq bo‘lgach, `index.html` dagi `og:image` manzilini to‘liq yozish: shunda havola ulashilganda rasm chiqadi.

## 1. Yorug‘ va tungi rejim aniq farq qilsin

- Asosiy sababi topildi va tuzatildi: Claude oynasi yorug‘ mavzuda bo‘lsa, saytning tungi ranglarini o‘zinikiga almashtirib qo‘yar edi. Endi har bir rejimning ranglari alohida yozilgan va oynaga bog‘liq emas.
- Qolgani: 3D modellar ikkala rejimda ham qora ko‘rinadi. Yorug‘ rejimda korpus ranglari va yoritish ochroq bo‘lsin.

## 2. Sayt va 3D modellar qotmasdan yuklansin

- Protsessor 4 barobar sekinlashtirilgan holatda qaysi ish sahifani to‘xtatib qo‘yishini o‘lchash.
- Sahnalarni bo‘laklab, bo‘sh vaqtda qurish. Karuselda bu qisman bor: sahna faqat sahifa tinch turganda quriladi, faqat oldingi va yonidagi loyihalar tayyorlanadi.
- Bir vaqtda chiziladigan sahnalar sonini cheklash.

## 3. Uchta yangi loyiha

Uchalasi ham karuselga yangi plastina bo‘lib qo‘shiladi (qanday qo‘shish README da).

| `id` | O‘zbekcha | Ruscha | Inglizcha |
| --- | --- | --- | --- |
| `ustoz` | Arduino Ustoz | Arduino Ustoz | Arduino Ustoz |
| `greenhouse` | ESP32 asosidagi aqlli issiqxona | Умная теплица на ESP32 | Smart greenhouse on ESP32 |
| `weather` | Andijon viloyati ob-havo monitoring tizimi | Система мониторинга погоды Андижанской области | Andijan Region weather monitoring system |

**Arduino Ustoz.** Holati: ishlaydigan prototip. Tayyor qismlari: o‘qituvchi va o‘quvchi paneli, kirish, sinflar, vazifalar, Arduino kodini kompilyatsiya qilish, Arduino Uno simulyatsiyasi, LED, tugma, buzzer va pin holatlari, breadboard’da ulash, avtomatik baholash, natijalar va tangalar. AI xizmati rejada. Sahna: noutbukda jonli kod muharriri, yonida Arduino Uno va breadboard. Namuna vazifa: yashil chiroq 2 soniya yonsin, 1 soniya o‘chsin.

**Aqlli issiqxona.** O‘zini o‘zi boshqaradi va veb-sayt orqali istalgan joydan kuzatiladi. Sahna: datchiklar, shamollatish, sug‘orish va telefondagi panel. Tugmalar: issiq kun, tuproq quridi, kech kirdi. Raqamlar namuna deb yoziladi. **Holatini aniqlash kerak.**

**Ob-havo monitoringi.** ESP32 qurilmalari turli hududlardan havo sifati, harorat va namlikni o‘lchab, asosiy tizimga yuboradi. Boshqa ko‘rsatkich qo‘shilmasin. Sahna: viloyat relyefi va unda turgan stansiyalar. Relyef manbasi: SRTM. Tuman chegaralari `js/scenes.js` dagi `TUMAN` da bor (geoBoundaries, UN OCHA ROCCA, CC BY 3.0 IGO), manbalar sahifada ko‘rsatiladi. **Holatini aniqlash kerak.**

## 4. Aniqlashtiriladigan ma’lumotlar

- Avtoqo‘ng‘iroq hozir maktabda ishlayaptimi. Saytda “Ishlab chiqilmoqda” deb yozilgan; dars jadvali va qurilmaning ko‘rinishi namuna.
- PCB dizayn uchun qaysi dastur ishlatiladi.
- Issiqlik monitoringi tizimidagi aniq vazifa.
- CV uchun ta’lim va ish tajribasi.
- Loyihalarning haqiqiy surat va videolari.
