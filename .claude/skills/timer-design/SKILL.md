---
name: timer-design
description: Teacher Timer's design language — purple identity, light/dark colors, fonts (Noto Kufi Arabic, Baloo 2), Arabic RTL with 0-9 digits, playful daily vs clean exam look, layout and control rules. Use before designing, restyling or adding any screen, panel, button, color, icon or text in this app, or when reviewing UI changes.
---

# Teacher Timer design language

The app is shown on school screens and projectors, read from the back of a classroom. Every UI change must fit the rules below. If a request breaks one, say so and ask before doing it.

## Identity

- **One purple identity in both modes.** Brand colors live in `src/styles/theme.css`; always use the CSS variables, never new hex values in component CSS.

| Variable | Value | Use |
| --- | --- | --- |
| `--accent` | #7f77dd | main purple, progress bar, focus rings |
| `--accent-strong` | #534ab7 | primary buttons, headings |
| `--accent-soft` | #eeedfe | soft fills, header band |
| `--accent-border` | #cecbf6 | input borders, tags |
| `--accent-ink` | #3c3489 | text on soft purple |
| `--amber` #ef9f27, `--coral` #d85a30, `--pink` #d4537e, `--blue` #378add, `--teal` #5dcaa5 | | playful accents (presets, shapes, confetti); coral also = errors and low time |

- **Light and dark themes** come from `[data-theme]` variables (`--daily-*`, `--exam-*`, `--btn-*`, `--entry-bg`, `--setup-*`). Every new surface needs both a light and a dark value. Theme is switched by ONE toggle button (moon/sun icon swap), never two.
- **No green and no colored full-screen backgrounds.** Backgrounds stay near-white (#fffcf5 daily, #fff exam) or dark navy. Color goes in accents only.

## Two moods

- **Daily = playful:** floating shapes, the animated sand clock, colorful preset chips, "Well done!" trophy and confetti at the end. Sand color steps purple → amber (≤50%) → coral (≤20%), wiggle when ≤10 s.
- **Exam = clean and calm:** purple header band with subject, grade tag and live clock; big digits; thin progress bar; start/end times; warning banner at 30/10/5 minutes; dark "Time's up · Pens down" screen. No decorations, no confetti.

## Type and numbers

- Fonts are bundled (offline): **Noto Kufi Arabic** for Arabic letters (fixed, no font picker), **Baloo 2** for Latin/digits in daily, **Segoe UI** for exam and panels. Font stacks put Kufi first so Arabic uses Kufi and digits fall through to the Latin font.
- **Digits are always 0-9**, also in Arabic. Never Arabic-Indic ٠-٩ in output; accept them in input and convert (`normalizeDigits`).
- Timer digits use `font-variant-numeric: tabular-nums` and `dir="ltr"`, sized with `clamp()` on `vh` so they fill the screen (daily `clamp(72px,22vh,260px)`, exam `clamp(90px,24vh,300px)`).
- Weights: 400 body, 500 buttons/labels, 600 headings and exam digits.

## Arabic and RTL

- Every text goes through `t()` with keys in **both** `src/i18n/en.json` and `ar.json` (a test checks this). Plurals use `key_few` etc.
- Arabic sets `<html dir="rtl">`. Use logical CSS (`inset-inline-start`, `margin-inline-end`), not left/right. Times, time entry boxes, progress bars and the clock stay `dir="ltr"`.
- Text the teacher types uses `dir="auto"` and goes through `escapeHtml` (or `textContent`).

## Layout and controls

- **Nothing moves when Start is pressed.** Space for errors and warnings is reserved; showing/hiding controls changes only opacity, never layout.
- While running, controls and the mouse pointer fade after 2.5 s (`autoHideWhileRunning`); they never hide while a button is armed. Mode switch, corner buttons and settings are hidden while running.
- Controls: one **Start/Pause** toggle, **Reset**, time entry boxes (MM:SS daily, H:MM:SS exam, with unit labels) and, in daily mode only, preset chips. Saved exams are never shown on the exam screen (students see it); they are picked in Settings with **Use**. **No "Set" button** — typing updates the time live and Start uses it.
- Exam lock: while an exam runs, Pause and Reset need a second click within 3 s ("Click again to …", amber pulse); Space/R do nothing.
- Shapes: pills (`border-radius: 999px`) for buttons and chips, 46 px round corner buttons, 10–12 px radius for inputs, 20 px for cards. Inputs 44 px+ high so they are easy to hit.
- **Small screens (web only):** everything for phones and tablets is in `src/styles/small.css`, inside media queries below 1024 x 600 (the Windows app's smallest window), so the app and projectors never change. The clock is sized with `cqw`/`cqh` of the stage. After a layout change, check 320, 375 and 768 px wide, and a phone on its side (812 x 375).
- Corner buttons (bottom, inline-end, stacked): settings ⚙, theme, language (ع/EN), fullscreen. Mode switch pill at bottom inline-start.
- Icons are inline SVG, `stroke="currentColor"`, round caps, ~2.2 stroke width.

## Behavior that is part of the design

- Silent by default; the end chime is optional (soft 3-note chime daily, 3 bell strikes exam).
- Respect `prefers-reduced-motion` for any new animation.
- Keyboard shortcuts use `e.code` (works with the Arabic layout): Space, R, F/F11, Esc.

## Checklist before finishing a UI change

1. Works in light **and** dark.
2. Works in English **and** Arabic (RTL), with 0-9 digits.
3. Nothing shifts when the timer starts, runs low or finishes.
4. Readable at projector distance (use `clamp`/`vh` for big text).
5. New texts added to both JSON files; `npm test` passes.
