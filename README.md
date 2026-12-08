# Food Schedule

A single-day night-shift food schedule, live macro & micronutrient tracker, 25-minute Bolognese batch cook guide, and calendar-free Stora Coop Bäckebol restock list.

**Live App:** https://zankae.github.io/This-Weeks-Recipe/

## Built around your actual Night-Shift Recomp Plan

- **Single-day circadian timeline (`14:00 → 05:00 → 14:00`):** Visual fasting, feeding, lifting, and 8.5–9h sleep strip with live clock position and next-meal countdown — zero calendars.
- **Instant day switches:** Toggle **Bolognese** vs **Kvarg Bowl**, **Work Shift** vs **Day Off**, **10%** vs **5% Nötfärs**, and **Single 02:30** vs **Split 02:30 + 04:00** pre-gym shake.
- **Visual-first schedule cards:** Check off meals as eaten to track *Eaten vs Planned* progress live; view the 5-layer anti-soggy Work Sandwich barrier diagram, run a 10-minute Chia Soak timer on Kvarg Bowl, edit any food's grams, and check off meal-attached supplements (with automatic non-beef-day Zinc & B-Complex logic).
- **Live Vitamins, Minerals & Macros:** Calculates calories, protein, carbs, fat, fiber, omega-3, 12 vitamins, and 10 minerals dynamically per gram from Livsmedelsverket Sweden / USDA estimates, complete with `Food Only` vs `+ Supplements`, Zinc:Copper & Potassium:Sodium ratios, and expandable per-ingredient source charts.
- **25-Minute Bolognese Cook Mode:** Portion scaler (`1–12` portions), Coop Sweden ingredient prep ticks with micronutrient role chips, and 6 interactive steps with built-in timers and optional baking-soda acidity neutralizer.
- **Calendar-free Coop Bäckebol List:** One-tap `4–2–1 Full Restock`, `Bolognese Pot (4×)`, or `Today Only` presets plus inline batch counters, SEK pack-price tracking, bought / in-cupboard ticks, and direct Coop search links.
- **Offline PWA & Backups:** Stored locally in IndexedDB (`food-schedule`) with validated JSON export/import (`Food-Schedule-YYYY-MM-DD.json`).

## Development

```sh
npm ci
npm run dev
npm test
npm run build
```

GitHub Actions builds, tests, and deploys `main` to GitHub Pages automatically.
