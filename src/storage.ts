import Dexie, { type Table } from "dexie";
import { z } from "zod";
import {
  createDefaultBologneseMeal,
  createDefaultLasagnaMeal,
  createDefaultScheduleData,
  type FoodScheduleData,
} from "./scheduleData";

export const CURRENT_SCHEMA_VERSION = 4;

const id = z.string().min(1).max(200);
const name = z.string().trim().min(1).max(160);
const amount = z.number().finite().positive().max(1000000);
const nonNeg = z.number().finite().min(0).max(1000000);
const unit = z.enum(["g", "kg", "ml", "l", "pcs"]);

const customNutritionSchema = z
  .record(z.string(), z.number().finite().min(0).max(1000000))
  .nullable()
  .optional();

const ingredientSchema = z.object({
  id,
  foodId: z.string().max(100).nullable(),
  name,
  searchTerm: z.string().max(200),
  category: z.string().min(1).max(80),
  amount,
  unit,
  gramsPerUnit: z.number().finite().positive().max(10000).nullable().optional(),
  note: z.string().max(200).optional(),
  microTags: z.array(z.string().max(40)).max(12).optional(),
  serveSide: z.boolean().optional(),
  prepGroup: z.enum(["ragu", "sauce", "assemble", "serve"]).optional(),
  customPer100: customNutritionSchema,
});

const mealSlotSchema = z.object({
  id,
  time: z.string().regex(/^\d{2}:\d{2}$/),
  name,
  frequencyLabel: z.string().max(120),
  kind: z.enum(["fasting", "meal"]),
  dinnerVariant: z.enum(["bolognese", "lasagna", "kvarg"]).optional(),
  optionalWorkday: z.boolean().optional(),
  accent: z.enum(["slate", "sage", "amber", "terracotta", "spruce"]),
  ingredients: z.array(ingredientSchema).max(200),
  prepTimeMin: z.number().int().min(0).max(600).optional(),
});

const packInfoSchema = z.object({
  packSize: amount.nullable(),
  packPrice: nonNeg.nullable(),
  availability: z.enum(["unchecked", "found", "substitute"]),
  checkedAt: z.string().max(100).nullable(),
});

const targetsSchema = z.object({
  heightCm: z.number().finite().min(100).max(250),
  weightKg: z.number().finite().min(30).max(250),
  kcalMin: z.number().finite().min(800).max(10000),
  kcalMax: z.number().finite().min(800).max(10000),
  proteinMin: z.number().finite().min(30).max(500),
  proteinTarget: z.number().finite().min(30).max(500),
  fatMin: z.number().finite().min(15).max(300),
  fatMax: z.number().finite().min(15).max(300),
  fiberMin: z.number().finite().min(5).max(150),
});

const legacyRestockCountsSchema = z.object({
  bolognesePortions: z.number().int().min(0).max(50),
  kvargBowls: z.number().int().min(0).max(50),
  workSandwiches: z.number().int().min(0).max(50),
  eggKesoMeals: z.number().int().min(0).max(50),
  preGymShakes: z.number().int().min(0).max(50),
});

const restockCountsSchema = legacyRestockCountsSchema.extend({
  lasagnaPortions: z.number().int().min(0).max(50),
});

const extrasSchema = z
  .array(
    z.object({
      id,
      name,
      amount,
      unit,
      category: z.string().min(1).max(80),
    }),
  )
  .max(500);

const checksSchema = z
  .array(
    z.object({
      key: z.string().max(500),
      signature: z.string().max(200),
      state: z.enum(["bought", "pantry"]),
    }),
  )
  .max(5000);

export const scheduleSchema = z.object({
  targets: targetsSchema,
  daySettings: z.object({
    dinnerMode: z.enum(["bolognese", "lasagna", "kvarg"]),
    isWorkDay: z.boolean(),
    beefFat: z.enum(["12%", "10%", "5%"]),
    splitPreGym: z.boolean(),
    includeBakingSoda: z.boolean(),
  }),
  meals: z.array(mealSlotSchema).min(1).max(30),
  eatenMealIds: z.array(id).max(100),
  skippedMealIds: z.array(id).max(100),
  takenSupplementIds: z.array(id).max(100),
  bologneseBatchPortions: z.number().int().min(1).max(24),
  lasagnaBatchPortions: z.number().int().min(1).max(24),
  cookedSteps: z.array(z.number().int().min(1).max(20)).max(30),
  lasagnaCookedSteps: z.array(z.number().int().min(1).max(20)).max(30),
  restockPreset: z.enum([
    "week-521",
    "week-lasagna",
    "bolognese-pot",
    "lasagna-tray",
    "today",
    "custom",
  ]),
  restockCounts: restockCountsSchema,
  packInfo: z.record(z.string(), packInfoSchema),
  extras: extrasSchema,
  checks: checksSchema,
});

const legacyV2ScheduleSchema = z.object({
  targets: targetsSchema,
  daySettings: z.object({
    dinnerMode: z.enum(["bolognese", "kvarg"]),
    isWorkDay: z.boolean(),
    beefFat: z.enum(["12%", "10%", "5%"]),
    splitPreGym: z.boolean(),
    includeBakingSoda: z.boolean(),
  }),
  meals: z.array(mealSlotSchema).min(1).max(30),
  eatenMealIds: z.array(id).max(100),
  skippedMealIds: z.array(id).max(100),
  takenSupplementIds: z.array(id).max(100),
  bologneseBatchPortions: z.number().int().min(1).max(24),
  cookedSteps: z.array(z.number().int().min(1).max(20)).max(30),
  restockPreset: z.enum(["week-521", "bolognese-pot", "today", "custom"]),
  restockCounts: legacyRestockCountsSchema,
  packInfo: z.record(z.string(), packInfoSchema),
  extras: extrasSchema,
  checks: checksSchema,
});

const legacyV1ScheduleSchema = z.object({
  targets: targetsSchema,
  daySettings: z.object({
    dinnerMode: z.enum(["bolognese", "kvarg"]),
    isWorkDay: z.boolean(),
    beefFat: z.enum(["10%", "5%"]),
    splitPreGym: z.boolean(),
    includeBakingSoda: z.boolean(),
  }),
  meals: z.array(mealSlotSchema).min(1).max(30),
  eatenMealIds: z.array(id).max(100),
  skippedMealIds: z.array(id).max(100),
  takenSupplementIds: z.array(id).max(100),
  bologneseBatchPortions: z.number().int().min(1).max(24),
  cookedSteps: z.array(z.number().int().min(1).max(20)).max(30),
  restockPreset: z.enum(["week-421", "bolognese-pot", "today", "custom"]),
  restockCounts: legacyRestockCountsSchema,
  packInfo: z.record(z.string(), packInfoSchema),
  extras: extrasSchema,
  checks: checksSchema,
});

function migrateV3ToV4(
  v3: z.infer<typeof scheduleSchema>,
): FoodScheduleData {
  const fresh = createDefaultScheduleData();
  const freshById = new Map(fresh.meals.map((m) => [m.id, m]));
  const updatedBolognese = createDefaultBologneseMeal();
  const updatedLasagna = createDefaultLasagnaMeal();

  let meals = v3.meals.map((meal) => {
    if (meal.id === "dinner-bolognese") return updatedBolognese;
    if (meal.id === "dinner-lasagna") return updatedLasagna;
    const freshMeal = freshById.get(meal.id);
    if (!freshMeal) return meal;
    const freshIngById = new Map(freshMeal.ingredients.map((i) => [i.id, i]));
    return {
      ...meal,
      ingredients: meal.ingredients.map((ing) => {
        const freshIng = freshIngById.get(ing.id);
        if (!freshIng || ing.note || !freshIng.note) return ing;
        return { ...ing, note: freshIng.note, searchTerm: freshIng.searchTerm };
      }),
    };
  });

  if (!meals.some((m) => m.id === "dinner-lasagna")) {
    const boloIdx = meals.findIndex((m) => m.id === "dinner-bolognese");
    meals =
      boloIdx >= 0
        ? [
            ...meals.slice(0, boloIdx + 1),
            updatedLasagna,
            ...meals.slice(boloIdx + 1),
          ]
        : [...meals, updatedLasagna];
  }

  return scheduleSchema.parse({
    ...v3,
    meals,
    cookedSteps: [],
    lasagnaCookedSteps: [],
  }) as FoodScheduleData;
}

function migrateV2ToV4(
  v2: z.infer<typeof legacyV2ScheduleSchema>,
): FoodScheduleData {
  const hasLasagna = v2.meals.some((m) => m.id === "dinner-lasagna");
  const lasagnaMeal = createDefaultLasagnaMeal();
  let meals = v2.meals;
  if (!hasLasagna) {
    const boloIdx = v2.meals.findIndex((m) => m.id === "dinner-bolognese");
    if (boloIdx >= 0) {
      meals = [
        ...v2.meals.slice(0, boloIdx + 1),
        lasagnaMeal,
        ...v2.meals.slice(boloIdx + 1),
      ];
    } else {
      meals = [...v2.meals, lasagnaMeal];
    }
  }

  const v3 = scheduleSchema.parse({
    ...v2,
    meals,
    lasagnaBatchPortions: 6,
    lasagnaCookedSteps: [],
    restockCounts: {
      ...v2.restockCounts,
      lasagnaPortions: 0,
    },
  });

  return migrateV3ToV4(v3);
}

function migrateV1ToV4(
  v1: z.infer<typeof legacyV1ScheduleSchema>,
): FoodScheduleData {
  const updatedBolognese = createDefaultBologneseMeal();
  const hasBolognese = v1.meals.some((m) => m.id === "dinner-bolognese");
  const meals = hasBolognese
    ? v1.meals.map((m) => (m.id === "dinner-bolognese" ? updatedBolognese : m))
    : [...v1.meals, updatedBolognese];

  const isLegacyDefaultTargets =
    v1.targets.kcalMin === 2500 && v1.targets.kcalMax === 2700;
  const targets = isLegacyDefaultTargets
    ? { ...v1.targets, kcalMin: 2200, kcalMax: 2500 }
    : v1.targets;

  const restockPreset =
    v1.restockPreset === "week-421" ? "week-521" : v1.restockPreset;
  const bologneseBatchPortions =
    v1.bologneseBatchPortions === 4 ? 5 : v1.bologneseBatchPortions;
  const restockCounts =
    (v1.restockPreset === "week-421" || v1.restockPreset === "bolognese-pot") &&
    v1.restockCounts.bolognesePortions === 4
      ? { ...v1.restockCounts, bolognesePortions: 5 }
      : v1.restockCounts;

  return migrateV2ToV4({
    ...v1,
    targets,
    daySettings: {
      ...v1.daySettings,
      beefFat: v1.daySettings.beefFat === "5%" ? "5%" : "12%",
    },
    meals,
    bologneseBatchPortions,
    cookedSteps: [],
    restockPreset,
    restockCounts,
  });
}

const backupEnvelopeV4 = z.object({
  app: z.literal("Food Schedule"),
  schemaVersion: z.literal(4),
  data: scheduleSchema,
});

const backupEnvelopeV3 = z.object({
  app: z.literal("Food Schedule"),
  schemaVersion: z.literal(3),
  data: scheduleSchema,
});

const backupEnvelopeV2 = z.object({
  app: z.literal("Food Schedule"),
  schemaVersion: z.literal(2),
  data: legacyV2ScheduleSchema,
});

const backupEnvelopeV1 = z.object({
  app: z.literal("Food Schedule"),
  schemaVersion: z.literal(1),
  data: legacyV1ScheduleSchema,
});

class FoodScheduleDatabase extends Dexie {
  snapshots!: Table<{
    id: string;
    data: FoodScheduleData;
    schemaVersion: number;
  }>;
  constructor() {
    super("food-schedule");
    this.version(1).stores({ snapshots: "&id" });
  }
}

const db = new FoodScheduleDatabase();

export async function loadData(): Promise<FoodScheduleData> {
  const row = await db.snapshots.get("current");
  if (!row) return createDefaultScheduleData();

  if (row.schemaVersion === CURRENT_SCHEMA_VERSION) {
    const parsed = scheduleSchema.safeParse(row.data);
    if (!parsed.success) return createDefaultScheduleData();
    return parsed.data as FoodScheduleData;
  }

  if (row.schemaVersion === 3) {
    try {
      const parsedV3 = scheduleSchema.safeParse(row.data);
      if (!parsedV3.success) return createDefaultScheduleData();
      const migrated = migrateV3ToV4(parsedV3.data);
      try {
        await saveData(migrated);
      } catch {
        // Keep migrated data in memory even if IndexedDB write is blocked
      }
      return migrated;
    } catch {
      return createDefaultScheduleData();
    }
  }

  if (row.schemaVersion === 2) {
    try {
      const parsedV2 = legacyV2ScheduleSchema.safeParse(row.data);
      if (!parsedV2.success) return createDefaultScheduleData();
      const migrated = migrateV2ToV4(parsedV2.data);
      try {
        await saveData(migrated);
      } catch {
        // Keep migrated data in memory even if IndexedDB write is blocked
      }
      return migrated;
    } catch {
      return createDefaultScheduleData();
    }
  }

  if (row.schemaVersion === 1) {
    try {
      const parsedV1 = legacyV1ScheduleSchema.safeParse(row.data);
      if (!parsedV1.success) return createDefaultScheduleData();
      const migrated = migrateV1ToV4(parsedV1.data);
      try {
        await saveData(migrated);
      } catch {
        // Keep migrated data in memory even if IndexedDB write is blocked
      }
      return migrated;
    } catch {
      return createDefaultScheduleData();
    }
  }

  return createDefaultScheduleData();
}

export async function saveData(data: FoodScheduleData): Promise<void> {
  const validated = scheduleSchema.parse(data) as FoodScheduleData;
  await db.snapshots.put({
    id: "current",
    schemaVersion: CURRENT_SCHEMA_VERSION,
    data: validated,
  });
}

export function parseBackup(text: string): FoodScheduleData {
  try {
    const json: unknown = JSON.parse(text);
    const v4 = backupEnvelopeV4.safeParse(json);
    if (v4.success) return v4.data.data as FoodScheduleData;
    const v3 = backupEnvelopeV3.safeParse(json);
    if (v3.success) return migrateV3ToV4(v3.data.data);
    const v2 = backupEnvelopeV2.safeParse(json);
    if (v2.success) return migrateV2ToV4(v2.data.data);
    const v1 = backupEnvelopeV1.safeParse(json);
    if (v1.success) return migrateV1ToV4(v1.data.data);
    throw new Error("Invalid schema");
  } catch {
    throw new Error(
      "This is not a valid Food Schedule backup. Nothing has been changed.",
    );
  }
}

export function makeBackup(data: FoodScheduleData): string {
  return JSON.stringify(
    {
      app: "Food Schedule",
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      data,
    },
    null,
    2,
  );
}
