# Food Schedule

A single-day night-shift food schedule, live macro & micronutrient tracker, Main Meal batch cook guide (Compact Bolognese & Recomp Lasagna), and calendar-free Stora Coop Bäckebol restock list — tailored for both phone and iPad.

**Live App:** https://zankae.github.io/Food-Schedule/

## Built around your actual Night-Shift Recomp Plan

- **Single-day circadian timeline (`14:00 → 05:00 → 14:00`):** Visual fasting, feeding, lifting, and 8.5–9h sleep strip with live clock position and next-meal countdown — zero calendars.
- **Instant day switches:** Swap **Compact Bolognese**, **Recomp Lasagna**, or **Kvarg Bowl** live to compare macros & micronutrients, plus toggle **Work Shift** vs **Day Off**, **12%** / **10%** / **5% Nötfärs**, and **Single 02:30** vs **Split 02:30 + 04:00** pre-gym shake.
- **Visual-first schedule cards:** Check off meals as eaten to track *Eaten vs Planned* progress live; view the 5-layer anti-soggy Work Sandwich barrier diagram, run a 10-minute Chia Soak timer on Kvarg Bowl, edit any food's grams, and check off meal-attached supplements (with automatic non-beef-day Zinc & B-Complex logic).
- **Live Vitamins, Minerals & Macros:** Calculates calories, protein, carbs, fat, fiber, omega-3, 12 vitamins, and 10 minerals dynamically per gram from Livsmedelsverket Sweden / USDA estimates, complete with Bolognese vs Lasagna live delta chips, `Food Only` vs `+ Supplements`, Zinc:Copper & Potassium:Sodium ratios, and expandable per-ingredient source charts.
- **Main Meal Cook Mode (Bolognese & Lasagna):** Switch between the 20-minute **Compact Bolognese** (`5×` pot: 1 kg beef, 400g spinach bag, 300g carrot bag, 160g drained canned mushrooms, 500g fullkornspasta pack) and 55-minute **Recomp Lasagna** (`6×` 30×22–25 cm tray: 800g beef, full 1L Mellanmjölk + flour cheese-béchamel, 400g spinach bag, 300g carrots, 160g drained canned mushrooms, ½ box 250g lasagneplattor, ½ block 250g Arla Protein Mild 10% + Pecorino; 21/21 micros ≥80% DV) with portion scaler (`1–12`), prep ticks, micronutrient role chips, and timed steps.
- **Calendar-free Coop Bäckebol List:** One-tap `Full Restock (5× Bolo)`, `Full Restock (6× Lasagna)`, `Bolognese Pot (5×)`, `Lasagna Tray (6×)`, or `Today Only` presets plus inline batch counters, SEK pack-price tracking, bought / in-cupboard ticks, and direct Coop search links.
- **Phone + iPad Offline PWA & Backups:** Responsive bottom-tab mobile layout and iPad sidebar layout, stored locally in IndexedDB (`food-schedule`) with automatic schema migration and validated JSON export/import (`Food-Schedule-YYYY-MM-DD.json`).

## Development

```sh
npm ci
npm run dev
npm test
npm run build
```

GitHub Actions builds, tests, and deploys `main` to GitHub Pages automatically.
