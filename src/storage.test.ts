import { describe, it, expect } from "vitest";
import { loadData, makeBackup, parseBackup, saveData } from "./storage";
import { createDefaultScheduleData } from "./scheduleData";

describe("Food Schedule storage and backups", () => {
  it("loads the default night-shift schedule when storage is empty and round-trips edits", async () => {
    const initial = await loadData();
    expect(initial.meals.some((m) => m.id === "dinner-bolognese")).toBe(true);

    const updated = {
      ...initial,
      daySettings: {
        ...initial.daySettings,
        dinnerMode: "kvarg" as const,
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

  it("round-trips Food Schedule backups, migrates v1 backups to Compact Bolognese, and rejects malformed files", () => {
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
        restockCounts: { ...fresh.restockCounts, bolognesePortions: 4 },
        meals: fresh.meals.map((m) =>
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

    const migrated = parseBackup(legacyV1Backup);
    expect(migrated.daySettings.beefFat).toBe("12%");
    expect(migrated.targets.kcalMin).toBe(2200);
    expect(migrated.targets.kcalMax).toBe(2500);
    expect(migrated.bologneseBatchPortions).toBe(5);
    expect(migrated.restockPreset).toBe("week-521");
    expect(migrated.restockCounts.bolognesePortions).toBe(5);
    expect(migrated.cookedSteps).toEqual([]);
    const bolo = migrated.meals.find((m) => m.id === "dinner-bolognese")!;
    expect(bolo.name).toBe("Compact Bolognese");
    expect(bolo.ingredients.some((i) => i.foodId === "mutti-tomatsas-basilika")).toBe(true);
    expect(migrated.packInfo["pecorino|g"]?.packPrice).toBe(54.9);
    expect(migrated.extras).toHaveLength(1);

    expect(() => parseBackup('{"app":"This-Weeks-Recipe"}')).toThrow(
      /Food Schedule backup/,
    );
    expect(() => parseBackup("not json")).toThrow();
  });
});
