import Dexie, { type Table } from "dexie";
import { z } from "zod";
import {
  createDefaultScheduleData,
  type FoodScheduleData,
} from "./scheduleData";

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
  customPer100: customNutritionSchema,
});

const mealSlotSchema = z.object({
  id,
  time: z.string().regex(/^\d{2}:\d{2}$/),
  name,
  frequencyLabel: z.string().max(120),
  kind: z.enum(["fasting", "meal"]),
  dinnerVariant: z.enum(["bolognese", "kvarg"]).optional(),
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

export const scheduleSchema = z.object({
  targets: z.object({
    heightCm: z.number().finite().min(100).max(250),
    weightKg: z.number().finite().min(30).max(250),
    kcalMin: z.number().finite().min(800).max(10000),
    kcalMax: z.number().finite().min(800).max(10000),
    proteinMin: z.number().finite().min(30).max(500),
    proteinTarget: z.number().finite().min(30).max(500),
    fatMin: z.number().finite().min(15).max(300),
    fatMax: z.number().finite().min(15).max(300),
    fiberMin: z.number().finite().min(5).max(150),
  }),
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
  restockCounts: z.object({
    bolognesePortions: z.number().int().min(0).max(50),
    kvargBowls: z.number().int().min(0).max(50),
    workSandwiches: z.number().int().min(0).max(50),
    eggKesoMeals: z.number().int().min(0).max(50),
    preGymShakes: z.number().int().min(0).max(50),
  }),
  packInfo: z.record(z.string(), packInfoSchema),
  extras: z
    .array(
      z.object({
        id,
        name,
        amount,
        unit,
        category: z.string().min(1).max(80),
      }),
    )
    .max(500),
  checks: z
    .array(
      z.object({
        key: z.string().max(500),
        signature: z.string().max(200),
        state: z.enum(["bought", "pantry"]),
      }),
    )
    .max(5000),
});

const backupEnvelope = z.object({
  app: z.literal("Food Schedule"),
  schemaVersion: z.literal(1),
  data: scheduleSchema,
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
  if (row.schemaVersion !== 1) return createDefaultScheduleData();
  const parsed = scheduleSchema.safeParse(row.data);
  if (!parsed.success) return createDefaultScheduleData();
  return parsed.data as FoodScheduleData;
}

export async function saveData(data: FoodScheduleData): Promise<void> {
  const validated = scheduleSchema.parse(data) as FoodScheduleData;
  await db.snapshots.put({
    id: "current",
    schemaVersion: 1,
    data: validated,
  });
}

export function parseBackup(text: string): FoodScheduleData {
  try {
    return backupEnvelope.parse(JSON.parse(text)).data as FoodScheduleData;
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
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      data,
    },
    null,
    2,
  );
}
