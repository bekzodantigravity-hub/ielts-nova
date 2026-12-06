# IELTS Nova — Loyiha Pasporti va Yangi Akkauntga O'tish Yo'riqnomasi

> **Eslatma:** Ushbu faylda hech qanday maxfiy parol yoki API token qiymatlari saqlanmagan (xavfsizlik uchun). Barcha haqiqiy maxfiy kalitlar lokal `.env.local` faylida (`.gitignore` da) hamda Vercel Environment Variables bo'limida saqlanadi.

---

## 1. Boshqa Gemini Pro Akkauntdan Qanday Davom Ettirasiz?

1. Yangi Gemini Pro akkaunt bilan Antigravity'ga kiring va ushbu papkani oching:
   - Lokal manzil: `c:\Users\user\Downloads\Ielts`
   - Boshqa kompyuterda:
     ```bash
     git clone https://github.com/bekzodantigravity-hub/ielts-nova.git
     ```
     so'ng eski kompyuterdagi `.env.local` faylini loyiha ildiziga nusxalang.
2. GitHub'ga (`git push origin main`) har safar push qilinganda **Vercel avtomatik deploy qiladi**.
3. Yangi Antigravity akkauntida xohlasangiz **Vercel** plaginiga (`bekzodantigravity-6913`) qayta kirib qo'ying.
4. Yangi chatda quyidagi **6-bo'limdagi tayyor prompt**ni birinchi xabar qilib yuboring — agent darhol butun kontekstni oladi.

> Antigravity / Gemini Pro obunasi tugashi **jonli saytni (`https://ielts-nova-omega.vercel.app`) to'xtatib qo'ymaydi**. Sayt Vercel + GitHub + Private Vercel Blob + Google AI Studio `GEMINI_API_KEY` orqali 24/7 mustaqil ishlaydi.

---

## 2. Loyiha Asosiy Ma'lumotlari

| Bo'lim | Qiymat |
|---|---|
| **Jonli Sayt (Production URL)** | https://ielts-nova-omega.vercel.app |
| **GitHub Repozitoriy** | `https://github.com/bekzodantigravity-hub/ielts-nova.git` (`main` branch) |
| **Vercel Akkaunt / Team ID** | `bekzodantigravity-6913` / `team_oYi5UJWMd4vViL7tsIMjDE5p` |
| **Vercel Project ID** | `prj_s20j0cg1TdZ3FyXNEWrAv0dBqzcC` (`ielts-nova`) |
| **Asosiy Bulutli Baza** | Private Vercel Blob — `ielts-nova-store` (`store_cXPbcGsTWf4vIucR`, `access: "private"`) |
| **Texnologiyalar** | Next.js `15.5` (App Router), React `19`, TypeScript `5.7`, Tailwind CSS `v4`, Framer Motion, `@vercel/blob`, `@google/genai`, `jsPDF`, `pdf-lib`, `html2canvas` |

---

## 3. Environment Kalitlari Ro'yxati (Qiymatlar `.env.local` va Vercel'da)

Vercel kalitlar sahifasi: `https://vercel.com/bekzodantigravity-6913/ielts-nova/settings/environment-variables`

| Kalit nomi | Vazifasi |
|---|---|
| `BLOB_READ_WRITE_TOKEN` | Private Vercel Blob (`ielts-nova-store`) — foydalanuvchilar, test natijalari, `/exam` natijalari, yuklangan audio/PDF fayllar. |
| `GEMINI_API_KEY` | Google AI Studio API kaliti — Writing AI baholash (`/api/evaluate-writing`, `/api/writing-coach`) va Admin PDF parser (`/api/admin/parse-pdf`, `/api/admin/gemini-file`). |
| `AUTH_SESSION_SECRET` | Foydalanuvchi va Admin HMAC cookie (`ielts_nova_session`, `ielts_nova_admin_session`) imzolash kaliti. |
| `ADMIN_EMAIL` | Asosiy admin elektron pochta manzili. |
| `ADMIN_PASSWORD` | Asosiy admin paroli. |
| `NEXT_PUBLIC_SUPABASE_URL` | Eski Supabase manzili *(o'lik host, `lib/exam-db.ts` ichida avtomatik chetlab o'tiladi; asosiy baza Vercel Blob)*. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Eski Supabase anon kaliti *(ishlatilmaydi)*. |

---

## 4. Bulutli Ma'lumotlar Bazasi Kalitlari (`lib/cloud-store.ts`)

- `ielts-nova-db/users-v1.json` — foydalanuvchilar, rollar (`user`/`admin`), paketlar (`free`/`pro`/`elite`), test natijalari (`attempts` — union-merge orqali doimiy saqlanadi), kunlik faollik (`activity`).
- `ielts-nova-db/cdi-mocks-v1.json` — `/exam` rasmiy CDI Mock imtihonlari va parollari.
- `ielts-nova-db/cdi-lobby-v1.json` — `/exam` kutish zali (lobby) ishtirokchilari.
- `ielts-nova-db/cdi-submissions-v1.json` — `/exam` topshirilgan natijalar + ustoz baholari.
- `ielts-nova-db/practice-tests-v1.json` — Admin paneldan qo'shilgan Listening va Reading mashq testlari.
- `ielts-nova-media/<id>.bin` + `ielts-nova-db/media-meta-<id>.json` — yuklangan audio/PDF fayllar (>3 MB fayllar ham bo'laklab bulutda yig'iladi).

---

## 5. Asosiy Bo'limlar va Funksiyalar

- **`/` (`app/page.tsx`, `components/direct-auth-entry.tsx`):** Reklamasiz to'g'ridan-to'g'ri kirish — sessiya bo'lsa darhol `/dashboard` ga o'tadi; aks holda 5 bosqichli ro'yxatdan o'tish (`Ro'yxatdan o'tish | Kirish`) avtomatik ochiladi.
- **`/dashboard/*`:**
  - **10 ta Light + 10 ta Dark dizayn (jami 20 ko'rinish)** + Oddiy rejim (Warm Sand Light / Midnight Navy Dark) + **Oddiy rejim**ga qaytish tugmasi (`lib/design-themes.ts`, `components/design-theme-picker.tsx`, `app/globals.css`).
  - **Ko'k (Royal Blue)** ichki va tashqi logolar (`app/icon.png`, `app/apple-icon.png`, `public/logo-mark.png`, `public/icon.png`, `public/logo.png`, `components/brand.tsx`).
  - Bo'limlar: `Bosh sahifa`, `To'liq Full Mock`, `Mock Testlar`, `Listening`, `Reading`, `Natijalar tahlili`, `Kunlik Streak`, `Sozlamalar`.
- **`/test/[testId]`:** 59+ tayyor Cambridge CDI testlari, Full Mock, Admin testlari + **4 rangli Highlight (Sariq, Yashil, Olovrang, Qizil)** (`lib/iframe-highlight-enhancer.ts`).
- **`/exam`:** Parolli proctor CDI imtihon xonasi + 4 rangli Highlight (`components/exam/question-highlight-area.tsx`, `components/exam/reading-highlight-pane.tsx`).
- **`/writing`:** Split-screen CDI Writing + Gemini AI baholash (`/api/evaluate-writing`, `/api/writing-coach`).
- **`/admin`:** Admin huquqli foydalanuvchilar uchun 1 bosishda parolsiz kirish, `Mock Exams (/exam)`, `Oddiy Rejim Testlari`, `Mock Natijalari` (2 bosqichli o'chirish himoyasi + PDF hisobot), `Foydalanuvchilar` (`FREE | PRO | ELITE | ADMIN`).

---

## 6. Yangi Akkaunt / Yangi Chat Uchun Tayyor Prompt

```text
Salom! Biz IELTS Nova loyihasini davom ettiryapmiz.
Avval loyihadagi PROJECT_HANDOFF.md faylini o'qib chiq.
- Lokal papka: c:\Users\user\Downloads\Ielts
- GitHub: https://github.com/bekzodantigravity-hub/ielts-nova.git (main branch)
- Jonli sayt (Vercel Production): https://ielts-nova-omega.vercel.app
- Vercel Project: prj_s20j0cg1TdZ3FyXNEWrAv0dBqzcC (team: team_oYi5UJWMd4vViL7tsIMjDE5p)
- Cloud DB: Private Vercel Blob (ielts-nova-store / lib/cloud-store.ts)

QAT'IY QOIDALAR:
1. /exam ichki dizayni, audio, Matrix jadvallari va Writing AI baholash (/api/evaluate-writing, /api/writing-coach) logikasiga men alohida so'ramagunimcha TEGMA!
2. Test natijalari (attempts va Mock Natijalari) union-merge bilan doim saqlanib qolsin — hech qachon o'chirib yuborma!
3. Har bir o'zgarishni tsc + npm run build bilan tekshir, GitHub (main) va Vercel Production'ga chiqar, jonli saytda tekshir va 100% tayyor bo'lganda menga O'zbek tilida QISQA va ANIQ hisobot ber.

Bugungi vazifamiz: [BU YERGA YANGI VAZIFANGIZNI YOZING]
```
