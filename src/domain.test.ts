import { describe, it, expect } from "vitest";
import {
  buildRestockShopping,
  calcDaySummary,
  calcNutrientContributors,
  getShiftClockState,
  resolveSupplements,
  timeToShiftMinutes,
} from "./domain";
import { createDefaultScheduleData } from "./scheduleData";

describe("Food Schedule nutrition & night-shift engine", () => {
  it("calculates Bolognese work-day macros and potassium close to the plan targets", () => {
    const data = createDefaultScheduleData();
    const summary = calcDaySummary(data, false);
    expect(summary.planned.kcal).toBeGreaterThan(2450);
    expect(summary.planned.kcal).toBeLessThan(2600);
    expect(summary.planned.protein).toBeGreaterThan(195);
    expect(summary.planned.protein).toBeLessThan(215);
    expect(summary.planned.fat).toBeGreaterThan(75);
    expect(summary.planned.fat).toBeLessThan(85);
    expect(summary.planned.potassium).toBeGreaterThan(3800);
    expect(summary.planned.potassium).toBeLessThan(5200);
  });

  it("drops calories and fat accurately when switching 10% beef to 5% beef", () => {
    const data10 = createDefaultScheduleData();
    const data5 = createDefaultScheduleData();
    data5.daySettings.beefFat = "5%";

    const s10 = calcDaySummary(data10, false);
    const s5 = calcDaySummary(data5, false);

    expect(s10.planned.kcal - s5.planned.kcal).toBeCloseTo(105, 0);
    expect(s10.planned.fat - s5.planned.fat).toBeCloseTo(12.5, 1);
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

  it("marks Zinc, B-Complex, and Potassium as covered on Bolognese days", () => {
    const data = createDefaultScheduleData();
    const supps = resolveSupplements(data);
    expect(supps.find((s) => s.id === "zinc")?.status).toBe("covered");
    expect(supps.find((s) => s.id === "b-complex")?.status).toBe("covered");
    expect(supps.find((s) => s.id === "potassium")?.status).toBe("covered");
    expect(supps.find((s) => s.id === "vit-d")?.targetSlotId).toBe(
      "work-sandwich",
    );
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

  it("aggregates restock shopping list without a calendar and invalidates stale checks", () => {
    const data = createDefaultScheduleData();
    const rows = buildRestockShopping(data);
    const beef = rows.find((r) => r.name.includes("Nötfärs"));
    expect(beef?.amount).toBe(1000);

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

    data.restockCounts.bolognesePortions = 8;
    expect(
      buildRestockShopping(data).find((r) => r.itemKey === beef!.itemKey)?.state,
    ).toBe("needed");
  });
});
