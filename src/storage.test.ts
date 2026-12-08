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

  it("round-trips Food Schedule backups and rejects unrelated or malformed files", () => {
    const fresh = createDefaultScheduleData();
    expect(parseBackup(makeBackup(fresh))).toEqual(fresh);
    expect(() => parseBackup('{"app":"This-Weeks-Recipe"}')).toThrow(
      /Food Schedule backup/,
    );
    expect(() => parseBackup("not json")).toThrow();
  });
});
