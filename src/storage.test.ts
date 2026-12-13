import { describe, it, expect } from "vitest";
import { loadData, makeBackup, parseBackup, saveData } from "./storage";
import { createDefaultScheduleData } from "./scheduleData";

describe("Food Schedule storage and backups", () => {
  it("loads the default night-shift schedule when storage is empty and round-trips edits", async () => {
    const initial = await loadData();
    expect(initial.meals.some((m) => m.id === "dinner-bolognese")).toBe(true);
    expect(initial.meals.some((m) => m.id === "dinner-lasagna")).toBe(true);

    const updated = {
      ...initial,
      daySettings: {
        ...initial.daySettings,
        dinnerMode: "lasagna" as const,
        isWorkDay: false,
      },
      extras: [
        {
          id: "coffee",
          name: "Black coffee beans",
          amount: 500,
          unit: "g" as const,
          category: "Pantry",
        },
      ],
    };
    await saveData(updated);
    expect(await loadData()).toEqual(updated);
  });

  it("round-trips Food Schedule backups, migrates v1 and v2 backups cleanly to v3, and rejects malformed files", () => {
    const fresh = createDefaultScheduleData();
    expect(parseBackup(makeBackup(fresh))).toEqual(fresh);

    const legacyV1Backup = JSON.stringify({
      app: "Food Schedule",
      schemaVersion: 1,
      data: {
        ...fresh,
        targets: { ...fresh.targets, kcalMin: 2500, kcalMax: 2700 },
        daySettings: { ...fresh.daySettings, beefFat: "10%" },
        bologneseBatchPortions: 4,
        cookedSteps: [1, 2],
        restockPreset: "week-421",
        restockCounts: {
          bolognesePortions: 4,
          kvargBowls: 2,
          workSandwiches: 5,
          eggKesoMeals: 7,
          preGymShakes: 5,
        },
        meals: fresh.meals
          .filter((m) => m.id !== "dinner-lasagna")
          .map((m) =>
            m.id === "dinner-bolognese"
              ? { ...m, name: "Nutrient-Dense Bolognese", ingredients: [] }
              : m,
          ),
        packInfo: {
          "pecorino|g": {
            packSize: 200,
            packPrice: 54.9,
            availability: "found",
            checkedAt: "2026-12-08T00:00:00Z",
          },
        },
        extras: [
          {
            id: "extra-1",
            name: "Black coffee",
            amount: 500,
            unit: "g",
            category: "Pantry",
          },
        ],
      },
    });

    const migratedV1 = parseBackup(legacyV1Backup);
    expect(migratedV1.daySettings.beefFat).toBe("12%");
    expect(migratedV1.targets.kcalMin).toBe(2200);
    expect(migratedV1.targets.kcalMax).toBe(2500);
    expect(migratedV1.bologneseBatchPortions).toBe(5);
    expect(migratedV1.lasagnaBatchPortions).toBe(6);
    expect(migratedV1.lasagnaCookedSteps).toEqual([]);
    expect(migratedV1.restockPreset).toBe("week-521");
    expect(migratedV1.restockCounts.bolognesePortions).toBe(5);
    expect(migratedV1.restockCounts.lasagnaPortions).toBe(0);
    expect(migratedV1.cookedSteps).toEqual([]);
    const bolo = migratedV1.meals.find((m) => m.id === "dinner-bolognese")!;
    expect(bolo.name).toBe("Compact Bolognese");
    expect(
      bolo.ingredients.some((i) => i.foodId === "mutti-tomatsas-basilika"),
    ).toBe(true);
    const lasagnaFromV1 = migratedV1.meals.find(
      (m) => m.id === "dinner-lasagna",
    )!;
    expect(lasagnaFromV1.name).toBe("Recomp Lasagna");
    expect(migratedV1.packInfo["pecorino|g"]?.packPrice).toBe(54.9);
    expect(migratedV1.extras).toHaveLength(1);

    const legacyV2Backup = JSON.stringify({
      app: "Food Schedule",
      schemaVersion: 2,
      data: {
        ...fresh,
        lasagnaBatchPortions: undefined,
        lasagnaCookedSteps: undefined,
        restockCounts: {
          bolognesePortions: 5,
          kvargBowls: 2,
          workSandwiches: 5,
          eggKesoMeals: 7,
          preGymShakes: 5,
        },
        meals: fresh.meals.filter((m) => m.id !== "dinner-lasagna"),
        packInfo: {
          "keso-4|g": {
            packSize: 500,
            packPrice: 36.9,
            availability: "found",
            checkedAt: "2026-12-11T00:00:00Z",
          },
        },
      },
    });

    const migratedV2 = parseBackup(legacyV2Backup);
    expect(migratedV2.meals.some((m) => m.id === "dinner-lasagna")).toBe(true);
    expect(migratedV2.lasagnaBatchPortions).toBe(6);
    expect(migratedV2.lasagnaCookedSteps).toEqual([]);
    expect(migratedV2.restockCounts.lasagnaPortions).toBe(0);
    expect(migratedV2.packInfo["keso-4|g"]?.packPrice).toBe(36.9);

    const legacyV3Backup = JSON.stringify({
      app: "Food Schedule",
      schemaVersion: 3,
      data: {
        ...fresh,
        lasagnaCookedSteps: [1, 2],
        meals: fresh.meals.map((m) =>
          m.id === "dinner-bolognese"
            ? {
                ...m,
                ingredients: m.ingredients.map((i) =>
                  i.id === "bo-pasta" ? { ...i, amount: 75 } : i,
                ),
              }
            : m.id === "dinner-lasagna"
              ? {
                  ...m,
                  ingredients: m.ingredients.filter(
                    (i) => i.foodId !== "wheat-flour",
                  ),
                }
              : m,
        ),
        packInfo: {
          "notfars 12% (swedish beef)|g": {
            packSize: 800,
            packPrice: 124,
            availability: "found",
            checkedAt: "2026-12-13T00:00:00Z",
          },
        },
      },
    });

    const migratedV3 = parseBackup(legacyV3Backup);
    const v4Bolo = migratedV3.meals.find((m) => m.id === "dinner-bolognese")!;
    const v4Lasagna = migratedV3.meals.find((m) => m.id === "dinner-lasagna")!;
    expect(v4Bolo.ingredients.find((i) => i.id === "bo-pasta")?.amount).toBe(
      100,
    );
    expect(v4Bolo.ingredients.find((i) => i.id === "bo-spinach")?.amount).toBe(
      80,
    );
    expect(
      v4Lasagna.ingredients.some((i) => i.foodId === "wheat-flour"),
    ).toBe(true);
    expect(
      v4Lasagna.ingredients.some((i) => i.foodId === "mushrooms-canned"),
    ).toBe(true);
    expect(migratedV3.lasagnaCookedSteps).toEqual([]);
    expect(
      migratedV3.packInfo["notfars 12% (swedish beef)|g"]?.packPrice,
    ).toBe(124);

    expect(() => parseBackup('{"app":"This-Weeks-Recipe"}')).toThrow(
      /Food Schedule backup/,
    );
    expect(() => parseBackup("not json")).toThrow();
  });
});
