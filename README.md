# Smart Life Planner

Shaxsiy vaqt va vazifalarni boshqarish tizimi. Vazifalaringizni muhimligi, deadline'i, davomiyligi,
bo‘sh vaqtlaringiz va doimiy kun tartibingizga qarab **avtomatik** kun jadvaliga joylaydi.

Texnologiyalar: React 18, Vite 5, JavaScript, CSS3, Lucide Icons, LocalStorage (backend kerak emas).

---

## 1. Ishga tushirish

### 1.1. Node.js o‘rnatish (bir marta)

1. https://nodejs.org saytiga kiring va **LTS** versiyasini (20 yoki 22) yuklab o‘rnating.
2. Terminal (Windows: PowerShell yoki CMD) oching va tekshiring:

```bash
node -v
npm -v
```

Ikkalasi ham versiya raqamini ko‘rsatsa — tayyor.

### 1.2. Loyihani ishga tushirish

ZIP arxivni oching, so‘ng terminalda loyiha papkasiga kiring:

```bash
cd smart-life-planner
npm install
npm run dev
```

- `npm install` — kerakli kutubxonalarni o‘rnatadi: `react`, `react-dom`, `lucide-react`, `vite`, `@vitejs/plugin-react`.
- `npm run dev` — saytni ishga tushiradi va brauzerda **http://localhost:5173** manzilini ochadi.

To‘xtatish: terminalda `Ctrl + C`.

### 1.3. Production build (ixtiyoriy)

```bash
npm run build      # tayyor sayt dist/ papkasiga yig‘iladi
npm run preview    # build natijasini http://localhost:4173 da ko‘rish
```

`dist/` papkasini istalgan statik hostingga (Netlify, Vercel, GitHub Pages) joylash mumkin.

---

## 2. Funksiyalardan foydalanish

Sayt birinchi marta ochilganda **namunaviy (demo) ma'lumotlar** bilan ochiladi: o‘tgan 3 haftalik tarix,
bugungi vazifalar, hali rejalashtirilmagan vazifalar va tayyor kun tartibi. Ularni Sozlamalar → “Hammasini tozalash”
orqali o‘chirib, o‘z ma'lumotlaringiz bilan boshlashingiz mumkin.

### Dashboard (Bosh sahifa)
- Bugungi sana, hafta kuni, salomlashuv va kunlik motivatsion jumla.
- Kartochkalar: bugungi vazifalar soni, bajarilgan, bajarilmagan, streak. Kartochkani bossangiz — tegishli ro‘yxat ochiladi.
- **Kunlik samaradorlik** foizi (halqa diagramma).
- **Keyingi vazifa** — hozirdan keyingi eng yaqin vazifa; “Bajarildi” tugmasi bilan belgilash mumkin.
- **Vaqt taqsimoti** — vazifalar / kun tartibi / bo‘sh vaqt va kategoriyalar bo‘yicha ulush.
- **Bugungi jadval** — kun tartibi + vazifalar + bo‘sh oraliqlar vaqt bo‘yicha.
- “Kunimni rejalashtirish” — bir bosishda bugungi kunni avtomatik rejalashtiradi.

### Mening vazifalarim
- “Yangi vazifa” — nom, izoh, kategoriya, muhimlik, davomiylik, kun, boshlash vaqti, deadline (+vaqti), holat.
- Filtrlar: Faol, Bugun, Kelgusi, Rejalashtirilmagan, Muddati o‘tgan, Bajarilgan, Barchasi.
- Qidiruv, kategoriya/muhimlik bo‘yicha filtr, saralash.
- Doiracha (✓) — bajarildi deb belgilash; qalam — tahrirlash; savat — o‘chirish (tasdiqlash so‘raladi).
- Tekshiruvlar: bo‘sh nom, 5–720 daqiqa davomiylik, deadline kundan oldin bo‘lmasligi, belgilangan vaqtning
  kun tartibi yoki boshqa vazifa bilan to‘qnashmasligi.

### Smart Planner
1. Kunni tanlang (bugun yoki kelajak).
2. **“Kunimni rejalashtirish”** tugmasini bosing.
3. Natija: nechta vazifa joylandi, nechtasi sig‘madi, ogohlantirishlar.
4. Sig‘magan vazifalar uchun keyingi bo‘sh vaqt taklif qilinadi — “… ga qo‘yish” tugmasi bilan qabul qiling.
5. Jadvaldagi har bir vazifani qo‘lda o‘zgartirish mumkin:
   - ✏️ vaqtini/kunini o‘zgartirish (to‘qnashuv tekshiriladi),
   - 🔒 qulflash/qulfdan chiqarish (qulflangan vazifa qayta rejalashtirishda siljimaydi),
   - ✖ jadvaldan olib tashlash (vazifa o‘chmaydi).
6. “Tozalash” — kun rejasidagi bajarilmagan vazifalarni jadvaldan olib tashlaydi.

### Kalendar
- **Oylik** — har bir katakda vazifalar va bajarilganlar soni; kunni bosing — o‘ng panelda o‘sha kun vazifalari.
  Katakni ikki marta bossangiz — shu kunga yangi vazifa qo‘shiladi.
- **Haftalik** — 7 kunlik vaqt jadvali (kun tartibi kulrang, vazifalar rangli). Kun sarlavhasini bossangiz — kunlik ko‘rinish.
- **Kunlik** — bitta kunning soatma-soat jadvali.
- Har bir ko‘rinishda “… ga vazifa” va “Rejalashtirish” tugmalari bor.

### Kun tartibi (Daily Routine)
- Doimiy odatlar: uyg‘onish, mashqlar, nonushta, o‘qish, ish, ingliz tili, dasturlash, dam olish, uyqu va boshqalar.
- Takrorlanish: har kuni, ish kunlari, dam olish kunlari yoki tanlangan kunlar.
- Turi: odat, ovqatlanish, dam olish, uyqu, doimiy band vaqt. Smart Planner bu vaqtlarga vazifa qo‘ymaydi.
- Yarim tundan o‘tadigan vaqtlar (masalan, uyqu 23:00–06:30) qo‘llab-quvvatlanadi.
- Kalit (switch) — vaqtincha o‘chirish; “Bugungi tartib” — bugun bajarilgan odatlarni belgilash.
- Tezkor shablonlar orqali bir bosishda qo‘shish. Bir-biri bilan to‘qnashadigan mashg‘ulotlar qo‘shilmaydi.

### Statistika
- 7 kun / 30 kun: bajarilgan vazifalar, bajarilish foizi, joriy va eng uzun streak.
- Kunlik ustunli grafik (jadval ko‘rinishiga o‘tish mumkin), oxirgi 8 haftalik statistika,
  kategoriyalar bo‘yicha vaqt taqsimoti, muhimlik bo‘yicha bajarilish.
- **Streak** — kamida bitta vazifa rejalashtirilgan va 80% dan ko‘pi bajarilgan ketma-ket kunlar.

### Sozlamalar
- Ismni o‘zgartirish.
- Kun boshlanishi va tugashi; vazifalar uchun **bo‘sh vaqt oynalari** (bir nechta bo‘lishi mumkin).
- Ishlash/dam olish: diqqat bloki uzunligi, qisqa va uzun tanaffus.
- Yorug‘ / Qorong‘i / Tizim mavzusi (sidebar pastidagi tugma orqali ham).
- Ma'lumotlar: JSON eksport, import, demo ma'lumotlarni tiklash, hammasini tozalash.

---

## 3. Smart Planner algoritmi

1. Kunning bo‘sh oynalari olinadi (Sozlamalar → bo‘sh vaqt oynalari, kun chegarasi ichida).
2. Kun tartibidagi doimiy mashg‘ulotlar, qulflangan va bajarilgan vazifalar band vaqt sifatida ayiriladi.
   Bugungi kun uchun hozirgi vaqtdan oldingi vaqt ham ayiriladi.
3. Boshlash vaqti berilgan vazifalar aynan o‘sha vaqtga qo‘yiladi (band bo‘lsa — ogohlantirish va boshqa joyga).
4. Qolganlari ustuvorlik balli bo‘yicha saralanadi: `muhimlik × 100 + deadline yaqinligi`
   (muddati o‘tgan +350, bugun +300, ertaga +200, 3 kun ichida +120, hafta ichida +50).
5. Har bir vazifa eng erta mos bo‘sh joyga qo‘yiladi; deadline vaqti bo‘lsa, undan oldin tugaydigan joy afzal.
6. Har vazifadan keyin qisqa tanaffus, diqqat blokidan uzun vazifadan keyin uzun tanaffus qo‘shiladi —
   vaqtlar hech qachon bir-biriga to‘qnashmaydi.
7. Sig‘magan vazifalar uchun keyingi 14 kun ichidagi birinchi bo‘sh joy taklif qilinadi.
8. Bugun yoki oldingi kunga allaqachon qo‘yilgan vazifalar keyingi kunni rejalashtirganda tortib olinmaydi.

---

## 4. Papkalar tuzilmasi

```
smart-life-planner/
├── index.html
├── package.json
├── vite.config.js
├── README.md
├── .gitignore
├── public/
│   └── favicon.svg
└── src/
    ├── main.jsx                  # kirish nuqtasi
    ├── App.jsx                   # layout + sahifalar almashinuvi (hash router)
    ├── context/
    │   └── AppContext.jsx        # global holat, LocalStorage, barcha amallar
    ├── utils/
    │   ├── date.js               # sana/vaqt yordamchilari (o‘zbekcha nomlar)
    │   ├── scheduler.js          # SMART PLANNER algoritmi, to‘qnashuv tekshiruvi
    │   ├── stats.js              # statistika, streak
    │   ├── storage.js            # LocalStorage, import tekshiruvi
    │   ├── constants.js          # kategoriyalar, muhimlik, motivatsion jumlalar
    │   └── demoData.js           # namunaviy ma'lumotlar
    ├── components/
    │   ├── Sidebar.jsx           # chap menyu (mobil: chiquvchi panel)
    │   ├── Modal.jsx             # umumiy modal oyna
    │   ├── Overlays.jsx          # bildirishnomalar + tasdiqlash oynasi
    │   ├── TaskModal.jsx         # vazifa qo‘shish/tahrirlash formasi
    │   ├── TaskCard.jsx          # vazifa kartochkasi
    │   ├── Agenda.jsx            # kunlik jadval ro‘yxati
    │   ├── Charts.jsx            # grafiklar (ustun, halqa, kategoriya)
    │   └── ui.jsx                # kichik UI bo‘laklari
    ├── pages/
    │   ├── Dashboard.jsx
    │   ├── Tasks.jsx
    │   ├── Planner.jsx
    │   ├── Calendar.jsx
    │   ├── Routine.jsx
    │   ├── Statistics.jsx
    │   └── Settings.jsx
    └── styles/
        └── index.css             # light/dark mavzu, responsive dizayn
```

## 5. Ma'lumotlar saqlanishi

Hammasi brauzerning LocalStorage xotirasida (`smart-life-planner:v1` kaliti) avtomatik saqlanadi —
sahifani yangilasangiz ham yo‘qolmaydi. Boshqa brauzer/kompyuterga o‘tkazish uchun Sozlamalar → Eksport/Import.

## 6. Muammolar

- **`npm` topilmadi** — Node.js o‘rnatilmagan yoki terminal qayta ochilmagan. O‘rnatgach terminalni yopib qayta oching.
- **5173 port band** — Vite avtomatik boshqa port (5174...) tanlaydi, terminaldagi manzilni oching.
- **Ma'lumotlarni noldan boshlash** — Sozlamalar → “Hammasini tozalash” yoki “Demo ma'lumotlarni tiklash”.
