import { describe, it, expect } from "vitest";
import {
  buildRestockShopping,
  calcDaySummary,
  calcMainMealComparison,
  calcNutrientContributors,
  displayAmount,
  getShiftClockState,
  resolveSupplements,
  timeToShiftMinutes,
} from "./domain";
import { createDefaultScheduleData } from "./scheduleData";

describe("Food Schedule nutrition & night-shift engine", () => {
  it("calculates zero-waste Compact Bolognese work-day macros and potassium close to the plan targets", () => {
    const data = createDefaultScheduleData();
    const summary = calcDaySummary(data, false);
    const bolo = summary.meals.find((m) => m.id === "dinner-bolognese")!;

    // Single portion Compact Bolognese (whole 500g pasta, 400g spinach, 300g carrots, 160g mushrooms)
    expect(bolo.nutrition.kcal).toBeGreaterThan(925);
    expect(bolo.nutrition.kcal).toBeLessThan(965);
    expect(bolo.nutrition.protein).toBeGreaterThan(60);
    expect(bolo.nutrition.protein).toBeLessThan(66);
    expect(bolo.nutrition.carbs).toBeGreaterThan(80);
    expect(bolo.nutrition.carbs).toBeLessThan(88);
    expect(bolo.nutrition.fat).toBeGreaterThan(35);
    expect(bolo.nutrition.fat).toBeLessThan(40);
    expect(bolo.nutrition.fiber).toBeGreaterThan(14);

    // Full work-day total (~2,372 kcal | 186g P | 225g C | 79g F | 30g fiber)
    expect(summary.planned.kcal).toBeGreaterThan(2330);
    expect(summary.planned.kcal).toBeLessThan(2420);
    expect(summary.planned.protein).toBeGreaterThan(182);
    expect(summary.planned.protein).toBeLessThan(192);
    expect(summary.planned.fat).toBeGreaterThan(75);
    expect(summary.planned.fat).toBeLessThan(83);
    expect(summary.planned.fiber).toBeGreaterThanOrEqual(30);
    expect(summary.planned.potassium).toBeGreaterThan(3900);
    expect(summary.planned.potassium).toBeLessThan(4300);
  });

  it("calculates zero-waste Recomp Lasagna (1L milk + flour béchamel) macros, hits 21/21 micronutrients >= 80% DV, and balances ratios", () => {
    const data = createDefaultScheduleData();
    data.daySettings.dinnerMode = "lasagna";

    const foodOnly = calcDaySummary(data, false);
    const withSupps = calcDaySummary(data, true);
    const lasagna = foodOnly.meals.find((m) => m.id === "dinner-lasagna")!;

    // Single slice (1/6 of 30x22-25cm tray): ~880 kcal | 67g P | 72g C | 36g F
    expect(lasagna.nutrition.kcal).toBeGreaterThan(855);
    expect(lasagna.nutrition.kcal).toBeLessThan(905);
    expect(lasagna.nutrition.protein).toBeGreaterThan(64);
    expect(lasagna.nutrition.protein).toBeLessThan(70);
    expect(lasagna.nutrition.carbs).toBeGreaterThan(68);
    expect(lasagna.nutrition.carbs).toBeLessThan(76);
    expect(lasagna.nutrition.fat).toBeGreaterThan(33);
    expect(lasagna.nutrition.fat).toBeLessThan(40);
    expect(lasagna.nutrition.fiber).toBeGreaterThan(11);

    // Full work-day total (~2,306 kcal | 190g P | 213g C | 78g F)
    expect(foodOnly.planned.kcal).toBeGreaterThan(2260);
    expect(foodOnly.planned.kcal).toBeLessThan(2355);
    expect(foodOnly.planned.protein).toBeGreaterThan(186);
    expect(foodOnly.planned.fat).toBeGreaterThan(74);
    expect(foodOnly.planned.fat).toBeLessThan(82);

    // Mineral ratios & Vitamin E boost from blended sunflower seeds + 400g spinach
    const znCu = withSupps.planned.zinc / withSupps.planned.copper;
    const kNa = withSupps.planned.potassium / withSupps.planned.sodium;
    expect(znCu).toBeGreaterThan(8);
    expect(znCu).toBeLessThan(15);
    expect(kNa).toBeGreaterThan(1.05);
    expect(withSupps.planned.vitE).toBeGreaterThanOrEqual(12); // >= 80% of 15 mg DV

    // Compare live against Bolognese via calcMainMealComparison
    const cmp = calcMainMealComparison(data, true);
    expect(cmp.lasagnaDay.microsHit80).toBe(cmp.lasagnaDay.microsTotal); // 21/21 zero gaps
    expect(cmp.lasagnaDay.microsHit80).toBeGreaterThan(
      cmp.bologneseDay.microsHit80,
    );
    expect(cmp.lasagnaPortion.protein).toBeGreaterThan(
      cmp.bolognesePortion.protein + 3,
    );
  });

  it("drops calories and fat accurately when switching 12% beef to 10% and 5% beef on both Bolognese and Lasagna", () => {
    const data12 = createDefaultScheduleData();
    const data10 = createDefaultScheduleData();
    data10.daySettings.beefFat = "10%";
    const data5 = createDefaultScheduleData();
    data5.daySettings.beefFat = "5%";

    const s12 = calcDaySummary(data12, false);
    const s10 = calcDaySummary(data10, false);
    const s5 = calcDaySummary(data5, false);

    expect(s12.planned.kcal - s10.planned.kcal).toBeCloseTo(28, 0);
    expect(s12.planned.fat - s10.planned.fat).toBeCloseTo(4, 1);

    expect(s12.planned.kcal - s5.planned.kcal).toBeCloseTo(112, 0);
    expect(s12.planned.fat - s5.planned.fat).toBeCloseTo(14, 1);

    // Same switch works on Lasagna (133.33g beef per slice)
    const las12 = createDefaultScheduleData();
    las12.daySettings.dinnerMode = "lasagna";
    const las5 = createDefaultScheduleData();
    las5.daySettings.dinnerMode = "lasagna";
    las5.daySettings.beefFat = "5%";
    const l12 = calcDaySummary(las12, false);
    const l5 = calcDaySummary(las5, false);
    expect(l12.planned.kcal - l5.planned.kcal).toBeCloseTo(74.7, 0);
    expect(l12.planned.fat - l5.planned.fat).toBeCloseTo(9.3, 1);
  });

  it("recalculates Kvarg day-off totals and activates non-beef supplements", () => {
    const data = createDefaultScheduleData();
    data.daySettings.dinnerMode = "kvarg";
    data.daySettings.isWorkDay = false;

    const summary = calcDaySummary(data, false);
    expect(summary.planned.kcal).toBeGreaterThan(1900);
    expect(summary.planned.kcal).toBeLessThan(2080);
    expect(summary.planned.protein).toBeGreaterThan(155);

    const supps = resolveSupplements(data);
    expect(supps.find((s) => s.id === "zinc")?.status).toBe("take");
    expect(supps.find((s) => s.id === "b-complex")?.status).toBe("take");
    expect(supps.find((s) => s.id === "vit-d")?.targetSlotId).toBe("egg-keso");
  });

  it("marks Zinc, B-Complex, and Potassium as covered on both Bolognese and Lasagna days", () => {
    for (const mode of ["bolognese", "lasagna"] as const) {
      const data = createDefaultScheduleData();
      data.daySettings.dinnerMode = mode;
      const supps = resolveSupplements(data);
      expect(supps.find((s) => s.id === "zinc")?.status).toBe("covered");
      expect(supps.find((s) => s.id === "b-complex")?.status).toBe("covered");
      expect(supps.find((s) => s.id === "potassium")?.status).toBe("covered");
      expect(supps.find((s) => s.id === "zinc")?.targetSlotId).toBe(
        mode === "lasagna" ? "dinner-lasagna" : "dinner-bolognese",
      );
      expect(supps.find((s) => s.id === "vit-d")?.targetSlotId).toBe(
        "work-sandwich",
      );
    }
  });

  it("computes per-ingredient contributors for vitamins and minerals", () => {
    const data = createDefaultScheduleData();
    const summary = calcDaySummary(data, false);
    const vitCSources = calcNutrientContributors(
      summary.meals,
      summary.supplements,
      "vitC",
      false,
      "planned",
    );
    expect(vitCSources.length).toBeGreaterThan(0);
    expect(vitCSources[0].label).toMatch(/paprika/i);
  });

  it("maps night-shift times across midnight (14:00 = 0, 04:30 = 870, 05:00 = 900)", () => {
    expect(timeToShiftMinutes("14:00")).toBe(0);
    expect(timeToShiftMinutes("18:00")).toBe(240);
    expect(timeToShiftMinutes("01:00")).toBe(660);
    expect(timeToShiftMinutes("04:30")).toBe(870);
    expect(timeToShiftMinutes("05:00")).toBe(900);

    const sleepState = getShiftClockState(new Date("2026-12-07T08:00:00"), [
      { id: "work-sandwich", time: "18:00", name: "Work Sandwich" },
    ]);
    expect(sleepState.phase).toBe("sleep");
    expect(sleepState.nextLabel).toContain("14:00");
  });

  it("aggregates 5-portion zero-waste Bolognese restock list and invalidates stale checks", () => {
    const data = createDefaultScheduleData();
    const rows = buildRestockShopping(data);
    const beef = rows.find((r) => r.name.includes("Nötfärs 12%"));
    const muttiSauce = rows.find((r) => r.name.includes("Mutti Tomatsås"));
    const muttiPuree = rows.find((r) => r.name.includes("Mutti Tomatpuré"));
    const carrots = rows.find((r) => r.name.includes("carrots"));
    const mushrooms = rows.find((r) => r.name.includes("champinjoner"));
    const spinach = rows.find((r) => r.name.includes("spenat"));
    const pepper = rows.find((r) => r.name.includes("paprika"));
    const oil = rows.find((r) => r.name.includes("olive oil"));
    const pasta = rows.find((r) => r.name.includes("Fullkornspasta"));

    expect(beef?.amount).toBe(1000);
    expect(muttiSauce?.amount).toBe(400);
    expect(muttiPuree?.amount).toBe(60);
    expect(carrots?.amount).toBe(300);
    expect(mushrooms?.amount).toBe(160);
    expect(spinach?.amount).toBe(400);
    expect(pepper?.amount).toBe(200);
    expect(oil?.amount).toBe(13);
    expect(pasta?.amount).toBe(500);

    data.packInfo[beef!.itemKey] = {
      packSize: 500,
      packPrice: 69.9,
      availability: "found",
      checkedAt: "2026-12-07T00:00:00Z",
    };
    const priced = buildRestockShopping(data).find(
      (r) => r.itemKey === beef!.itemKey,
    )!;
    expect(priced.packs).toBe(2);
    expect(priced.buyCost).toBeCloseTo(139.8, 2);

    data.checks = [
      { key: priced.key, signature: priced.signature, state: "bought" },
    ];
    expect(
      buildRestockShopping(data).find((r) => r.itemKey === beef!.itemKey)?.state,
    ).toBe("bought");

    data.restockCounts.bolognesePortions = 10;
    expect(
      buildRestockShopping(data).find((r) => r.itemKey === beef!.itemKey)?.state,
    ).toBe("needed");
  });

  it("rounds 6-slice Recomp Lasagna tray quantities cleanly to Coop pack sizes without over-counting", () => {
    const data = createDefaultScheduleData();
    data.restockPreset = "lasagna-tray";
    data.restockCounts = {
      bolognesePortions: 0,
      lasagnaPortions: 6,
      kvargBowls: 0,
      workSandwiches: 0,
      eggKesoMeals: 0,
      preGymShakes: 0,
    };

    const rows = buildRestockShopping(data);
    const beef = rows.find((r) => r.name.includes("Nötfärs 12%"))!;
    const tomatoes = rows.find((r) => r.name.includes("Krossade tomater"))!;
    const milk = rows.find((r) => r.name.includes("Mellanmjölk"))!;
    const flour = rows.find((r) => r.name.includes("Vetemjöl"))!;
    const spinach = rows.find((r) => r.name.includes("spenat"))!;
    const carrots = rows.find((r) => r.name.includes("carrots"))!;
    const mushrooms = rows.find((r) => r.name.includes("champinjoner"))!;
    const cheese = rows.find((r) => r.name.includes("Arla Protein"))!;
    const seeds = rows.find((r) => r.name.includes("Solroskärnor"))!;
    const sheets = rows.find((r) => r.name.includes("Lasagneplattor"))!;

    expect(beef.amount).toBeLessThanOrEqual(800);
    expect(tomatoes.amount).toBeLessThanOrEqual(800);
    expect(milk.amount).toBeLessThanOrEqual(1000);
    expect(flour.amount).toBe(60);
    expect(spinach.amount).toBeLessThanOrEqual(400);
    expect(carrots.amount).toBe(300);
    expect(mushrooms.amount).toBeLessThanOrEqual(160);
    expect(cheese.amount).toBeLessThanOrEqual(250);
    expect(seeds.amount).toBe(60);
    expect(sheets.amount).toBeLessThanOrEqual(250);

    // Clean whole-pack display formatting
    expect(displayAmount(beef.amount, beef.unit)).toBe("800 g");
    expect(displayAmount(milk.amount, milk.unit)).toBe("1 l");
    expect(displayAmount(spinach.amount, spinach.unit)).toBe("400 g");
    expect(displayAmount(mushrooms.amount, mushrooms.unit)).toBe("160 g");
    expect(displayAmount(sheets.amount, sheets.unit)).toBe("250 g");
    expect(displayAmount(cheese.amount, cheese.unit)).toBe("250 g");

    data.packInfo[beef.itemKey] = {
      packSize: 800,
      packPrice: 124,
      availability: "found",
      checkedAt: "2026-12-13T00:00:00Z",
    };
    data.packInfo[milk.itemKey] = {
      packSize: 1000,
      packPrice: 11.95,
      availability: "found",
      checkedAt: "2026-12-13T00:00:00Z",
    };
    data.packInfo[tomatoes.itemKey] = {
      packSize: 400,
      packPrice: 21.9,
      availability: "found",
      checkedAt: "2026-12-13T00:00:00Z",
    };
    data.packInfo[spinach.itemKey] = {
      packSize: 400,
      packPrice: 15.62,
      availability: "found",
      checkedAt: "2026-12-13T00:00:00Z",
    };

    const pricedRows = buildRestockShopping(data);
    expect(pricedRows.find((r) => r.itemKey === beef.itemKey)?.packs).toBe(1);
    expect(pricedRows.find((r) => r.itemKey === milk.itemKey)?.packs).toBe(1);
    expect(pricedRows.find((r) => r.itemKey === tomatoes.itemKey)?.packs).toBe(
      2,
    );
    expect(pricedRows.find((r) => r.itemKey === spinach.itemKey)?.packs).toBe(
      1,
    );
  });
});
