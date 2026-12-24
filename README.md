<div dir="rtl">

# مؤقت المعلم

مؤقت عدّ تنازلي مجاني لشاشات المدارس وأجهزة العرض، **بالعربية والإنجليزية**.

**[▶ جرّبه الآن في المتصفح](https://samad20.github.io/teacher-timer/)** بدون تثبيت، أو [ثبّته على ويندوز](#التثبيت).

[English ↓](#teacher-timer)

## وضعان

**يومي** — لأنشطة الفصل. ساعة رملية ملونة، وأرقام كبيرة، وأزرار أوقات سريعة، واحتفال بالقصاصات الملونة مع "أحسنتم!" عند انتهاء الوقت.

**اختبار** — هادئ وواضح. المادة والصف في الأعلى، والساعة الحالية، وشريط التقدم، ووقت البداية والنهاية، وتنبيهات عند بقاء 30 و10 و5 دقائق، وشاشة كاملة "انتهى الوقت · ضعوا الأقلام" في النهاية. أثناء الاختبار يحتاج الإيقاف والإعادة إلى ضغطتين حتى لا تُوقف ضغطة خاطئة الاختبار.

## المزايا

- العربية (من اليمين إلى اليسار) والإنجليزية، والأرقام دائماً 0–9
- وضع فاتح وداكن
- اكتب أي وقت أو اختر وقتاً سريعاً
- اسم النشاط والمادة والصف والأوقات السريعة والاختبارات المحفوظة من ⚙ الإعدادات
- صوت اختياري عند انتهاء الوقت (صامت افتراضياً)
- ملء الشاشة لجهاز العرض، وتبقى الشاشة مضاءة أثناء عمل المؤقت
- تختفي الأزرار ومؤشر الفأرة أثناء عمل المؤقت
- يعمل بدون إنترنت، وكل شيء يُحفظ على جهازك
- لا يحتاج صلاحيات المسؤول للتثبيت

## التثبيت

1. حمّل الملف `Teacher-Timer_1.0.0_x64-setup.exe` من [صفحة الإصدارات](https://github.com/samad20/teacher-timer/releases/latest).
2. شغّله واتبع الخطوات.

يحتاج ويندوز 10 أو 11. قد يظهر "Windows protected your PC" لأن المثبّت غير موقّع؛ اضغط **More info ← Run anyway**.

### نسخة المتصفح

تحتاج إلى الإنترنت لفتح الصفحة، وتُحفظ الإعدادات في المتصفح نفسه فقط. وتعمل على الحاسوب والأجهزة اللوحية والهواتف. للاختبارات ننصح بنسخة ويندوز.

## اختصارات لوحة المفاتيح

| المفتاح | الوظيفة |
| --- | --- |
| Space | تشغيل / إيقاف مؤقت (ليس أثناء الاختبار) |
| R | إعادة (ليس أثناء الاختبار) |
| F أو F11 | ملء الشاشة |
| Esc | الخروج من ملء الشاشة أو إغلاق الإعدادات |
| Enter | في خانات الوقت: ابدأ |

تعمل الاختصارات مع لوحة المفاتيح العربية والإنجليزية.

## الترخيص

[MIT](LICENSE) © 2026 Samad20

</div>

---

# Teacher Timer

A free countdown timer for school screens and projectors, in **English and Arabic**.

**[▶ Use it now in your browser](https://samad20.github.io/teacher-timer/)** with nothing to install, or [install it on Windows](#install).

[العربية ↑](#مؤقت-المعلم)

## Two modes

**Daily** — for classroom activities. A colorful sand clock, big numbers, quick time buttons, and confetti with "Well done!" when time is up.

**Exam** — clean and calm. The subject and grade at the top, the current time, a progress bar, the start and end time, warnings at 30, 10 and 5 minutes left, and a full "Time's up · Pens down" screen at the end. While an exam runs, Pause and Reset need two clicks so one stray click can't stop it.

## Features

- English and Arabic (right-to-left), always with 0–9 digits
- Light and dark theme
- Type any time, or pick a quick time
- Your own activity label, exam subject and grade, quick times and saved exams (⚙ Settings)
- Optional end sound (silent by default)
- Fullscreen for the projector; the screen stays awake while the timer runs
- Controls and the mouse pointer hide while the timer runs
- Works offline; everything is saved on your computer
- No admin rights needed to install

## Install

1. Download `Teacher-Timer_1.0.0_x64-setup.exe` from the [Releases page](https://github.com/samad20/teacher-timer/releases/latest).
2. Run it and follow the steps.

Windows 10 or 11 is needed. The app uses Microsoft Edge WebView2, which Windows already has; if it is missing, the installer gets it (this needs internet once).

Windows may show "Windows protected your PC" because the installer is not signed. Click **More info → Run anyway**.

### Browser version

It needs internet to open the page, and settings are saved only in that browser. It works on computers, tablets and phones. For exams we recommend the Windows app.

## Keyboard shortcuts

| Key | Does |
| --- | --- |
| Space | Start / pause (not during a running exam) |
| R | Reset (not during a running exam) |
| F or F11 | Fullscreen on / off |
| Esc | Leave fullscreen, or close Settings |
| Enter | In the time boxes: start |

The shortcuts work with the English and the Arabic keyboard.

## Build it yourself

You need [Node.js](https://nodejs.org) 20+, [Rust](https://rustup.rs) and the Microsoft C++ Build Tools ([Tauri prerequisites](https://tauri.app/start/prerequisites/)).

```powershell
npm install
npm run tauri dev     # run while developing
npm test              # run the tests
npm run tauri build   # make the installer in src-tauri/target/release/bundle/nsis
```

Made with [Tauri](https://tauri.app) and TypeScript. Fonts: Baloo 2 and Noto Kufi Arabic (SIL Open Font License).

## License

[MIT](LICENSE) © 2026 Samad20
