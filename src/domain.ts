import {
  calcIngredientNutrition,
  emptyNutrition,
  MICRONUTRIENT_META,
  sumNutrition,
  type MicroKey,
  type NutrientKey,
  type NutritionTotals,
  type Unit,
} from "./nutrition";
import {
  SUPPLEMENTS,
  type Availability,
  type FoodScheduleData,
  type MealSlot,
  type PackInfo,
  type RestockCounts,
  type ScheduleIngredient,
  type SupplementRule,
} from "./scheduleData";

export const AISLE_ORDER = [
  "Produce",
  "Meat & fish",
  "Dairy & eggs",
  "Pantry",
  "Frozen",
  "Supplements & Other",
] as const;

export interface ResolvedIngredient extends ScheduleIngredient {
  nutrition: NutritionTotals;
}

export interface ResolvedMeal extends MealSlot {
  active: boolean;
  eaten: boolean;
  resolvedIngredients: ResolvedIngredient[];
  nutrition: NutritionTotals;
}

export interface ResolvedSupplement extends SupplementRule {
  targetSlotId: string;
  status: "take" | "covered" | "optional";
  taken: boolean;
  displayReason: string;
}

export interface NutrientContributor {
  id: string;
  label: string;
  source: string;
  value: number;
  sharePct: number;
}

export interface ShoppingRow {
  key: string;
  itemKey: string;
  name: string;
  searchTerm: string;
  category: string;
  amount: number;
  unit: Unit;
  packSize: number | null;
  packPrice: number | null;
  packs: number | null;
  buyCost: number | null;
  availability: Availability;
  checkedAt: string | null;
  sources: string[];
  signature: string;
  state: "needed" | "bought" | "pantry";
  extraIds: string[];
}

export interface ShiftClockState {
  currentOffsetMin: number; // 0 = 14:00, 900 = 05:00, 1440 = 14:00 next day
  phase: "fasting" | "eating" | "sleep";
  nowLabel: string;
  nextLabel: string;
  countdownLabel: string;
  nextMealId: string | null;
}

export function normalizeName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}

export function shoppingItemKey(name: string, unit: Unit): string {
  const normUnit: Unit = unit === "kg" ? "g" : unit === "l" ? "ml" : unit;
  return `${normalizeName(name)}|${normUnit}`;
}

export function resolveMealIngredients(
  meal: MealSlot,
  data: FoodScheduleData,
): ResolvedIngredient[] {
  return meal.ingredients.map((item) => {
    let resolved: ScheduleIngredient = item;
    if (
      (meal.id === "dinner-bolognese" || meal.id === "dinner-lasagna") &&
      (item.foodId === "notfars-12" ||
        item.foodId === "notfars-10" ||
        item.foodId === "notfars-5")
    ) {
      if (data.daySettings.beefFat === "5%") {
        resolved = {
          ...item,
          foodId: "notfars-5",
          name: "Nötfärs 5% (extra lean beef)",
          searchTerm: "nötfärs 5%",
        };
      } else if (data.daySettings.beefFat === "10%") {
        resolved = {
          ...item,
          foodId: "notfars-10",
          name: "Nötfärs 10% (Swedish beef)",
          searchTerm: "nötfärs 10%",
        };
      } else {
        resolved = {
          ...item,
          foodId: "notfars-12",
          name: "Nötfärs 12% (Swedish beef)",
          searchTerm: "nötfärs 12%",
        };
      }
    }
    return {
      ...resolved,
      nutrition: calcIngredientNutrition(resolved),
    };
  });
}

export function resolveDayMeals(data: FoodScheduleData): ResolvedMeal[] {
  return data.meals
    .filter(
      (m) =>
        !m.dinnerVariant || m.dinnerVariant === data.daySettings.dinnerMode,
    )
    .map((meal) => {
      const resolvedIngredients = resolveMealIngredients(meal, data);
      const nutrition = sumNutrition(
        resolvedIngredients.map((i) => i.nutrition),
      );
      const workSkipped =
        meal.optionalWorkday === true && !data.daySettings.isWorkDay;
      const active =
        !workSkipped && !data.skippedMealIds.includes(meal.id);
      const eaten = active && data.eatenMealIds.includes(meal.id);
      return {
        ...meal,
        active,
        eaten,
        resolvedIngredients,
        nutrition,
      };
    });
}

export function resolveSupplements(
  data: FoodScheduleData,
): ResolvedSupplement[] {
  const dinnerSlotId =
    data.daySettings.dinnerMode === "bolognese"
      ? "dinner-bolognese"
      : data.daySettings.dinnerMode === "lasagna"
        ? "dinner-lasagna"
        : "dinner-kvarg";
  const isBeefDay =
    data.daySettings.dinnerMode === "bolognese" ||
    data.daySettings.dinnerMode === "lasagna";
  const workActive =
    data.daySettings.isWorkDay &&
    !data.skippedMealIds.includes("work-sandwich");

  return SUPPLEMENTS.map((supp) => {
    const targetSlotId =
      supp.defaultSlotId === "dinner"
        ? dinnerSlotId
        : !workActive && supp.dayOffSlotId
          ? supp.dayOffSlotId
          : supp.defaultSlotId;

    let status: ResolvedSupplement["status"] = "take";
    if (supp.rule === "non-beef-only") {
      status = isBeefDay ? "covered" : "take";
    } else if (supp.rule === "optional-non-beef") {
      status = isBeefDay ? "covered" : "optional";
    }

    const displayReason =
      status === "covered"
        ? (supp.coveredReason ?? supp.shortReason)
        : supp.shortReason;

    return {
      ...supp,
      targetSlotId,
      status,
      taken: data.takenSupplementIds.includes(supp.id),
      displayReason,
    };
  });
}

export function supplementTotals(
  supps: ResolvedSupplement[],
  mode: "planned" | "taken",
): NutritionTotals {
  const out = emptyNutrition();
  for (const supp of supps) {
    const include =
      mode === "planned"
        ? supp.status === "take"
        : supp.taken && supp.status !== "covered";
    if (!include) continue;
    for (const [k, v] of Object.entries(supp.nutrients)) {
      if (v) out[k as NutrientKey] += v;
    }
  }
  return out;
}

export function calcDaySummary(
  data: FoodScheduleData,
  includeSupplements = false,
) {
  const meals = resolveDayMeals(data);
  const supplements = resolveSupplements(data);

  const activeMeals = meals.filter((m) => m.active && m.kind === "meal");
  const eatenMeals = activeMeals.filter((m) => m.eaten);

  const foodPlanned = sumNutrition(activeMeals.map((m) => m.nutrition));
  const foodEaten = sumNutrition(eatenMeals.map((m) => m.nutrition));

  const suppPlanned = includeSupplements
    ? supplementTotals(supplements, "planned")
    : emptyNutrition();
  const suppEaten = includeSupplements
    ? supplementTotals(supplements, "taken")
    : emptyNutrition();

  const planned = sumNutrition([foodPlanned, suppPlanned]);
  const eaten = sumNutrition([foodEaten, suppEaten]);

  const trackedMicros = MICRONUTRIENT_META.filter((m) => !m.isLimit);
  const microsHit80 = trackedMicros.filter(
    (m) => planned[m.key] / m.rda >= 0.8,
  ).length;
  const microsHit100 = trackedMicros.filter(
    (m) => planned[m.key] / m.rda >= 1.0,
  ).length;

  return {
    meals,
    supplements,
    activeMeals,
    eatenMeals,
    planned,
    eaten,
    foodPlanned,
    suppPlanned,
    microsHit80,
    microsHit100,
    microsTotal: trackedMicros.length,
  };
}

export function calcNutrientContributors(
  meals: ResolvedMeal[],
  supplements: ResolvedSupplement[],
  key: MicroKey,
  includeSupplements: boolean,
  mode: "planned" | "eaten",
): NutrientContributor[] {
  const entries: Omit<NutrientContributor, "sharePct">[] = [];

  for (const meal of meals) {
    if (!meal.active || meal.kind !== "meal") continue;
    if (mode === "eaten" && !meal.eaten) continue;
    for (const item of meal.resolvedIngredients) {
      const value = item.nutrition[key] ?? 0;
      if (value > 0.001) {
        entries.push({
          id: `${meal.id}-${item.id}`,
          label: item.name,
          source: `${meal.time} · ${meal.name}`,
          value,
        });
      }
    }
  }

  if (includeSupplements) {
    for (const supp of supplements) {
      const include =
        mode === "planned"
          ? supp.status === "take"
          : supp.taken && supp.status !== "covered";
      if (!include) continue;
      const value = supp.nutrients[key] ?? 0;
      if (value > 0.001) {
        entries.push({
          id: `supp-${supp.id}`,
          label: `${supp.name} (${supp.dose})`,
          source: "Supplement",
          value,
        });
      }
    }
  }

  const total = entries.reduce((sum, e) => sum + e.value, 0);
  return entries
    .sort((a, b) => b.value - a.value)
    .slice(0, 6)
    .map((e) => ({
      ...e,
      sharePct: total > 0 ? Math.round((e.value / total) * 100) : 0,
    }));
}

/**
 * Maps a 24h clock time ("HH:MM") onto Marcus's night-shift day starting at 14:00 (0 min)
 * through 05:00 sleep start (900 min) to 14:00 next day (1440 min).
 */
export function timeToShiftMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr) || 0;
  const m = Number(mStr) || 0;
  const clockMin = h * 60 + m;
  return (clockMin - 14 * 60 + 1440) % 1440;
}

export function formatCountdown(minutes: number): string {
  const clamped = Math.max(0, Math.round(minutes));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  if (h === 0) return `in ${m}m`;
  if (m === 0) return `in ${h}h`;
  return `in ${h}h ${m}m`;
}

export function getShiftClockState(
  now: Date,
  activeMeals: { id: string; time: string; name: string }[],
): ShiftClockState {
  const h = now.getHours();
  const m = now.getMinutes();
  const nowLabel = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  const offset = (h * 60 + m - 14 * 60 + 1440) % 1440;

  if (offset >= 900) {
    const minsToWake = 1440 - offset;
    return {
      currentOffsetMin: offset,
      phase: "sleep",
      nowLabel,
      nextLabel: "Wake up (14:00)",
      countdownLabel: formatCountdown(minsToWake),
      nextMealId: "wake",
    };
  }

  const upcoming = activeMeals
    .map((slot) => ({ ...slot, offset: timeToShiftMinutes(slot.time) }))
    .filter((slot) => slot.offset > offset)
    .sort((a, b) => a.offset - b.offset);

  const firstFeedingOffset = activeMeals
    .map((s) => timeToShiftMinutes(s.time))
    .filter((o) => o > 0)
    .sort((a, b) => a - b)[0];

  const phase: ShiftClockState["phase"] =
    firstFeedingOffset !== undefined && offset < firstFeedingOffset
      ? "fasting"
      : "eating";

  if (upcoming.length > 0) {
    const next = upcoming[0];
    return {
      currentOffsetMin: offset,
      phase,
      nowLabel,
      nextLabel: `${next.time} ${next.name}`,
      countdownLabel: formatCountdown(next.offset - offset),
      nextMealId: next.id,
    };
  }

  return {
    currentOffsetMin: offset,
    phase: "eating",
    nowLabel,
    nextLabel: "Sleep window (05:00)",
    countdownLabel: formatCountdown(900 - offset),
    nextMealId: null,
  };
}

export function calcMainMealComparison(
  data: FoodScheduleData,
  includeSupplements = true,
) {
  const bologneseDay = calcDaySummary(
    { ...data, daySettings: { ...data.daySettings, dinnerMode: "bolognese" } },
    includeSupplements,
  );
  const lasagnaDay = calcDaySummary(
    { ...data, daySettings: { ...data.daySettings, dinnerMode: "lasagna" } },
    includeSupplements,
  );
  const bologneseMeal = bologneseDay.meals.find(
    (m) => m.id === "dinner-bolognese",
  );
  const lasagnaMeal = lasagnaDay.meals.find((m) => m.id === "dinner-lasagna");

  return {
    bologneseDay,
    lasagnaDay,
    bolognesePortion: bologneseMeal?.nutrition ?? emptyNutrition(),
    lasagnaPortion: lasagnaMeal?.nutrition ?? emptyNutrition(),
  };
}

export function effectiveRestockCounts(data: FoodScheduleData): RestockCounts {
  if (data.restockPreset === "today") {
    const meals = resolveDayMeals(data);
    const isActive = (id: string) =>
      meals.some((m) => m.id === id && m.active);
    return {
      bolognesePortions: isActive("dinner-bolognese") ? 1 : 0,
      lasagnaPortions: isActive("dinner-lasagna") ? 1 : 0,
      kvargBowls: isActive("dinner-kvarg") ? 1 : 0,
      workSandwiches: isActive("work-sandwich") ? 1 : 0,
      eggKesoMeals: isActive("egg-keso") ? 1 : 0,
      preGymShakes: isActive("pre-gym") ? 1 : 0,
    };
  }
  return data.restockCounts;
}

export function buildRestockShopping(data: FoodScheduleData): ShoppingRow[] {
  const counts = effectiveRestockCounts(data);
  const groups = new Map<string, ShoppingRow>();

  const add = (
    name: string,
    searchTerm: string,
    category: string,
    amount: number,
    unit: Unit,
    source: string,
    extraId?: string,
  ) => {
    if (amount <= 0) return;
    const multiplier = unit === "kg" || unit === "l" ? 1000 : 1;
    const normUnit: Unit = unit === "kg" ? "g" : unit === "l" ? "ml" : unit;
    const itemKey = shoppingItemKey(name, normUnit);
    const key = `restock|${itemKey}`;
    const savedPack: PackInfo | undefined = data.packInfo[itemKey];

    let row = groups.get(key);
    if (!row) {
      row = {
        key,
        itemKey,
        name,
        searchTerm,
        category,
        amount: 0,
        unit: normUnit,
        packSize: savedPack?.packSize ?? null,
        packPrice: savedPack?.packPrice ?? null,
        packs: null,
        buyCost: null,
        availability: savedPack?.availability ?? "unchecked",
        checkedAt: savedPack?.checkedAt ?? null,
        sources: [],
        signature: "",
        state: "needed",
        extraIds: [],
      };
      groups.set(key, row);
    }
    row.amount += amount * multiplier;
    if (source && !row.sources.includes(source)) row.sources.push(source);
    if (extraId) row.extraIds.push(extraId);
  };

  const mealMultiplier: Record<string, number> = {
    "work-sandwich": counts.workSandwiches,
    "egg-keso": counts.eggKesoMeals,
    "pre-gym": counts.preGymShakes,
    "dinner-bolognese": counts.bolognesePortions,
    "dinner-lasagna": counts.lasagnaPortions,
    "dinner-kvarg": counts.kvargBowls,
  };

  for (const meal of data.meals) {
    const mult = mealMultiplier[meal.id] ?? 0;
    if (mult <= 0) continue;
    const resolved = resolveMealIngredients(meal, data);
    for (const item of resolved) {
      add(
        item.name,
        item.searchTerm,
        item.category,
        item.amount * mult,
        item.unit,
        `${mult}× ${meal.name}`,
      );
    }
  }

  for (const extra of data.extras) {
    add(
      extra.name,
      extra.name,
      extra.category,
      extra.amount,
      extra.unit,
      "Extra",
      extra.id,
    );
  }

  const aisleIndex = (cat: string) => {
    const idx = AISLE_ORDER.indexOf(cat as (typeof AISLE_ORDER)[number]);
    return idx === -1 ? 99 : idx;
  };

  return [...groups.values()]
    .map((row) => {
      row.amount = Math.round(row.amount * 1e6) / 1e6;
      if (row.packPrice !== null && row.packSize !== null && row.packSize > 0) {
        row.packs = Math.ceil(Number((row.amount / row.packSize).toFixed(8)));
        row.buyCost = row.packs * row.packPrice;
      }
      row.signature = `${row.amount}|${row.packSize}|${row.packPrice}`;
      row.state =
        data.checks.find(
          (c) => c.key === row.key && c.signature === row.signature,
        )?.state ?? "needed";
      return row;
    })
    .sort(
      (a, b) =>
        aisleIndex(a.category) - aisleIndex(b.category) ||
        a.name.localeCompare(b.name),
    );
}

export function dateISO(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function decimal(value: string): number | null {
  const clean = value.trim().replace(",", ".");
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(clean)) return null;
  const num = Number(clean);
  return Number.isFinite(num) && num <= 1000000 ? num : null;
}

export const quantity = (value: number) =>
  new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 }).format(value);

export const money = (value: number) =>
  `${new Intl.NumberFormat("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)} kr`;

export const coopSearch = (term: string) =>
  `https://www.coop.se/handla/sok/?q=${encodeURIComponent(term)}`;

export function displayAmount(amount: number, unit: Unit): string {
  const shown =
    Math.abs(amount - Math.round(amount)) < 0.06 ? Math.round(amount) : amount;
  if (unit === "g" && shown >= 1000) return `${quantity(shown / 1000)} kg`;
  if (unit === "ml" && shown >= 1000) return `${quantity(shown / 1000)} l`;
  return `${quantity(shown)} ${unit}`;
}
