import type { NutritionTotals, Unit } from "./nutrition";

export type Availability = "unchecked" | "found" | "substitute";
export type DinnerMode = "bolognese" | "kvarg";
export type BeefFat = "10%" | "5%";
export type RestockPreset = "week-421" | "bolognese-pot" | "today" | "custom";

export interface ScheduleIngredient {
  id: string;
  foodId: string | null;
  name: string;
  searchTerm: string;
  category: string;
  amount: number;
  unit: Unit;
  gramsPerUnit?: number | null;
  note?: string;
  microTags?: string[];
  /** For Bolognese batch cooking: whether this is served on the side vs cooked in the pot. */
  serveSide?: boolean;
  /** Optional custom nutrition per 100g/ml for user-created foods not in FOOD_CATALOGUE. */
  customPer100?: Partial<NutritionTotals> | null;
}

export interface MealSlot {
  id: string;
  time: string;
  name: string;
  frequencyLabel: string;
  kind: "fasting" | "meal";
  dinnerVariant?: DinnerMode;
  optionalWorkday?: boolean;
  accent: "slate" | "sage" | "amber" | "terracotta" | "spruce";
  ingredients: ScheduleIngredient[];
  prepTimeMin?: number;
}

export interface SupplementRule {
  id: string;
  name: string;
  dose: string;
  defaultSlotId: string;
  dayOffSlotId?: string;
  rule: "daily" | "non-beef-only" | "optional-non-beef";
  shortReason: string;
  coveredReason?: string;
  nutrients: Partial<NutritionTotals>;
}

export interface BologneseStep {
  step: number;
  title: string;
  timerSeconds: number;
  chips: string[];
  action: string;
  highlight?: string;
  optionalTip?: string;
}

export interface PackInfo {
  packSize: number | null;
  packPrice: number | null;
  availability: Availability;
  checkedAt: string | null;
}

export interface ShoppingCheck {
  key: string;
  signature: string;
  state: "bought" | "pantry";
}

export interface ShoppingExtra {
  id: string;
  name: string;
  amount: number;
  unit: Unit;
  category: string;
}

export interface RestockCounts {
  bolognesePortions: number;
  kvargBowls: number;
  workSandwiches: number;
  eggKesoMeals: number;
  preGymShakes: number;
}

export interface UserTargets {
  heightCm: number;
  weightKg: number;
  kcalMin: number;
  kcalMax: number;
  proteinMin: number;
  proteinTarget: number;
  fatMin: number;
  fatMax: number;
  fiberMin: number;
}

export interface DaySettings {
  dinnerMode: DinnerMode;
  isWorkDay: boolean;
  beefFat: BeefFat;
  splitPreGym: boolean;
  includeBakingSoda: boolean;
}

export interface FoodScheduleData {
  targets: UserTargets;
  daySettings: DaySettings;
  meals: MealSlot[];
  eatenMealIds: string[];
  skippedMealIds: string[];
  takenSupplementIds: string[];
  bologneseBatchPortions: number;
  cookedSteps: number[];
  restockPreset: RestockPreset;
  restockCounts: RestockCounts;
  packInfo: Record<string, PackInfo>;
  extras: ShoppingExtra[];
  checks: ShoppingCheck[];
}

export const SANDWICH_LAYERS = [
  { label: "Top Bread", detail: "1 slice (~34g)", tone: "bread" },
  { label: "Bresaola", detail: "35g lean cured beef", tone: "meat" },
  { label: "Fig Balsamic Glaze", detail: "15 ml · sealed inside", tone: "glaze" },
  { label: "Arla Protein 10% Cheese", detail: "100g · moisture barrier", tone: "cheese" },
  { label: "Bottom Bread", detail: "1 slice (~34g)", tone: "bread" },
] as const;

export const BOLOGNESE_STEPS: BologneseStep[] = [
  {
    step: 1,
    title: "Prep Veg",
    timerSeconds: 360,
    chips: ["Onion", "4 cloves garlic", "Mushrooms", "Red bell pepper", "Coarse-grated carrots"],
    action: "Roughly chop onion, garlic, mushrooms & peppers; coarsely grate carrots.",
  },
  {
    step: 2,
    title: "Sauté Aromatics",
    timerSeconds: 300,
    chips: ["1.5 tbsp olive oil", "Onion", "Carrots", "Mushrooms", "Garlic (last 30s)"],
    action: "Medium-high heat: soften onion, carrots & mushrooms 4–5 min, then garlic 30s.",
  },
  {
    step: 3,
    title: "Brown Beef",
    timerSeconds: 300,
    chips: ["1 kg nötfärs", "Break up finely"],
    action: "Add beef to the pot and break up until completely browned.",
  },
  {
    step: 4,
    title: "Simmer Pot",
    timerSeconds: 900,
    chips: ["2 cans tomatoes", "3 tbsp purée", "Drained red lentils", "Oxfond", "Oregano · Thyme · Jozo salt"],
    action: "Stir in tomatoes, purée, lentils, oxfond & spices. Simmer uncovered 15 min until thick.",
  },
  {
    step: 5,
    title: "Preserve Vitamins",
    timerSeconds: 300,
    chips: ["250g frozen spinach", "Diced red bell peppers"],
    action: "Stir in spinach & diced peppers for the final 5 minutes only.",
    highlight: "Protects heat-sensitive Vitamin C",
    optionalTip: "Optional: stir in ¼ tsp baking soda at the end to neutralize acidity before 05:00 sleep.",
  },
  {
    step: 6,
    title: "Portion & Serve",
    timerSeconds: 0,
    chips: ["4 containers (~625g sauce)", "100g dry fullkornspasta", "15g Pecorino"],
    action: "Divide evenly into 4 boxes. Serve each with 100g fullkornspasta & 15g Pecorino.",
  },
];

export const SUPPLEMENTS: SupplementRule[] = [
  {
    id: "vit-d",
    name: "Vitamin D3",
    dose: "2,000 IU (50 µg)",
    defaultSlotId: "work-sandwich",
    dayOffSlotId: "egg-keso",
    rule: "daily",
    shortReason: "Take early in waking day — protects 05:00 sleep",
    nutrients: { vitD: 50 },
  },
  {
    id: "turmeric",
    name: "Turmeric",
    dose: "Daily cap",
    defaultSlotId: "egg-keso",
    rule: "daily",
    shortReason: "With 01:00 eggs — away from post-gym beef iron",
    nutrients: {},
  },
  {
    id: "omega-3",
    name: "Omega-3",
    dose: "2g fish oil",
    defaultSlotId: "dinner",
    rule: "daily",
    shortReason: "Take with 04:30 meal fat for absorption",
    nutrients: { omega3: 1.2 },
  },
  {
    id: "magnesium",
    name: "Magnesium",
    dose: "250 mg",
    defaultSlotId: "dinner",
    rule: "daily",
    shortReason: "04:30 right before bed · sleep & recovery",
    nutrients: { magnesium: 250 },
  },
  {
    id: "zinc",
    name: "Zinc",
    dose: "15 mg",
    defaultSlotId: "dinner",
    rule: "non-beef-only",
    shortReason: "Non-beef day — take with Kvarg bowl",
    coveredReason: "Covered by beef on Bolognese day",
    nutrients: { zinc: 15 },
  },
  {
    id: "b-complex",
    name: "Vitamin B Complex",
    dose: "1 cap",
    defaultSlotId: "dinner",
    rule: "non-beef-only",
    shortReason: "Non-beef day — take with Kvarg bowl",
    coveredReason: "Covered by beef on Bolognese day",
    nutrients: {
      vitB1: 1.5,
      vitB2: 1.7,
      vitB3: 20,
      vitB5: 10,
      vitB6: 2,
      folate: 200,
      vitB12: 6,
    },
  },
  {
    id: "potassium",
    name: "Potassium",
    dose: "Optional 400 mg",
    defaultSlotId: "dinner",
    rule: "optional-non-beef",
    shortReason: "Optional on Kvarg day",
    coveredReason: "Food already provides ~4,200 mg",
    nutrients: { potassium: 400 },
  },
];

export const RESTOCK_PRESETS: Record<
  Exclude<RestockPreset, "custom">,
  { label: string; sub: string; counts?: RestockCounts }
> = {
  "week-421": {
    label: "4–2–1 Full Restock",
    sub: "4× Bolo · 2× Kvarg · 5× Work · 7× Daily",
    counts: {
      bolognesePortions: 4,
      kvargBowls: 2,
      workSandwiches: 5,
      eggKesoMeals: 7,
      preGymShakes: 7,
    },
  },
  "bolognese-pot": {
    label: "Bolognese Pot (4×)",
    sub: "1 big batch + pasta & Pecorino",
    counts: {
      bolognesePortions: 4,
      kvargBowls: 0,
      workSandwiches: 0,
      eggKesoMeals: 0,
      preGymShakes: 0,
    },
  },
  today: {
    label: "Today Only (1 Day)",
    sub: "Matches your active single-day plan",
  },
};

export function createDefaultScheduleData(): FoodScheduleData {
  return {
    targets: {
      heightCm: 185,
      weightKg: 82,
      kcalMin: 2500,
      kcalMax: 2700,
      proteinMin: 155,
      proteinTarget: 180,
      fatMin: 65,
      fatMax: 85,
      fiberMin: 30,
    },
    daySettings: {
      dinnerMode: "bolognese",
      isWorkDay: true,
      beefFat: "10%",
      splitPreGym: false,
      includeBakingSoda: false,
    },
    meals: [
      {
        id: "wake",
        time: "14:00",
        name: "Wake Up & Fast",
        frequencyLabel: "4h fast · Water & black coffee",
        kind: "fasting",
        accent: "slate",
        ingredients: [],
      },
      {
        id: "work-sandwich",
        time: "18:00",
        name: "Work Sandwich",
        frequencyLabel: "5× / wk · Work shifts",
        kind: "meal",
        optionalWorkday: true,
        accent: "sage",
        prepTimeMin: 3,
        ingredients: [
          {
            id: "ws-bread",
            foodId: "bread-wholegrain",
            name: "Bread (2 slices)",
            searchTerm: "grovt bröd fullkorn",
            category: "Pantry",
            amount: 68,
            unit: "g",
            microTags: ["Fiber", "B1"],
          },
          {
            id: "ws-bresaola",
            foodId: "bresaola",
            name: "Bresaola",
            searchTerm: "bresaola",
            category: "Meat & fish",
            amount: 35,
            unit: "g",
            microTags: ["Lean P", "B12"],
          },
          {
            id: "ws-cheese",
            foodId: "arla-protein-cheese-10",
            name: "Arla Protein Mild 10% cheese",
            searchTerm: "arla protein mild 10%",
            category: "Dairy & eggs",
            amount: 100,
            unit: "g",
            microTags: ["32.5g P", "Calcium", "Barrier"],
          },
          {
            id: "ws-glaze",
            foodId: "fig-balsamic-glaze",
            name: "Ella's fig balsamic glaze",
            searchTerm: "fikon balsamvinäger glaze",
            category: "Pantry",
            amount: 15,
            unit: "ml",
            microTags: ["Glaze"],
          },
        ],
      },
      {
        id: "egg-keso",
        time: "01:00",
        name: "Egg & Keso Sandwiches",
        frequencyLabel: "Daily",
        kind: "meal",
        accent: "amber",
        prepTimeMin: 8,
        ingredients: [
          {
            id: "ek-bread",
            foodId: "bread-wholegrain",
            name: "Bread (2 slices)",
            searchTerm: "grovt bröd fullkorn",
            category: "Pantry",
            amount: 68,
            unit: "g",
            microTags: ["Fiber", "B1"],
          },
          {
            id: "ek-keso",
            foodId: "keso-naturell",
            name: "Keso (50g / sandwich)",
            searchTerm: "keso naturell",
            category: "Dairy & eggs",
            amount: 100,
            unit: "g",
            microTags: ["Casein", "B12"],
          },
          {
            id: "ek-eggs",
            foodId: "eggs",
            name: "Fried eggs",
            searchTerm: "ägg",
            category: "Dairy & eggs",
            amount: 2,
            unit: "pcs",
            gramsPerUnit: 60,
            microTags: ["Iodine", "Selenium", "B2"],
          },
          {
            id: "ek-fat",
            foodId: "frying-fat",
            name: "Frying fat",
            searchTerm: "smör rapsolja",
            category: "Dairy & eggs",
            amount: 5,
            unit: "g",
            microTags: ["Vit E"],
          },
          {
            id: "ek-lingon",
            foodId: "lingonsylt",
            name: "Lingonsylt (2 tbsp)",
            searchTerm: "lingonsylt",
            category: "Pantry",
            amount: 30,
            unit: "g",
            microTags: ["Quick C"],
          },
          {
            id: "ek-pecorino",
            foodId: "pecorino",
            name: "Pecorino",
            searchTerm: "pecorino",
            category: "Dairy & eggs",
            amount: 10,
            unit: "g",
            microTags: ["Calcium"],
          },
        ],
      },
      {
        id: "pre-gym",
        time: "02:30",
        name: "Pre-Gym Shake",
        frequencyLabel: "Daily · Pre-training",
        kind: "meal",
        accent: "terracotta",
        prepTimeMin: 2,
        ingredients: [
          {
            id: "pg-bananas",
            foodId: "bananas",
            name: "Medium bananas",
            searchTerm: "bananer",
            category: "Produce",
            amount: 2,
            unit: "pcs",
            gramsPerUnit: 115,
            microTags: ["Potassium", "B6"],
          },
          {
            id: "pg-whey",
            foodId: "whey-protein",
            name: "Whey protein (1.5 scoops)",
            searchTerm: "vassleprotein whey",
            category: "Supplements & Other",
            amount: 45,
            unit: "g",
            microTags: ["35g Fast P"],
          },
          {
            id: "pg-creatine",
            foodId: "creatine",
            name: "Creatine monohydrate",
            searchTerm: "kreatin monohydrat",
            category: "Supplements & Other",
            amount: 5,
            unit: "g",
            microTags: ["ATP · Strength"],
          },
        ],
      },
      {
        id: "dinner-bolognese",
        time: "04:30",
        name: "Nutrient-Dense Bolognese",
        frequencyLabel: "4× / wk · ¼ of pot",
        kind: "meal",
        dinnerVariant: "bolognese",
        accent: "spruce",
        prepTimeMin: 25,
        ingredients: [
          {
            id: "bo-beef",
            foodId: "notfars-10",
            name: "Nötfärs 10% (Swedish beef)",
            searchTerm: "nötfärs 10%",
            category: "Meat & fish",
            amount: 250,
            unit: "g",
            microTags: ["B12", "Heme Iron", "Zinc", "Se"],
          },
          {
            id: "bo-oil",
            foodId: "olive-oil",
            name: "Extra virgin olive oil",
            searchTerm: "extra virgin olivolja",
            category: "Pantry",
            amount: 5,
            unit: "g",
            microTags: ["Vit E", "A/E/K uptake"],
          },
          {
            id: "bo-tomatoes",
            foodId: "crushed-tomatoes",
            name: "Krossade tomater",
            searchTerm: "krossade tomater",
            category: "Pantry",
            amount: 200,
            unit: "g",
            microTags: ["Lycopene", "K", "Vit C"],
          },
          {
            id: "bo-puree",
            foodId: "tomato-puree",
            name: "Tomatpuré",
            searchTerm: "tomatpuré",
            category: "Pantry",
            amount: 11,
            unit: "g",
            microTags: ["Lycopene", "Copper"],
          },
          {
            id: "bo-pepper",
            foodId: "red-bell-pepper",
            name: "Röd paprika (red bell pepper)",
            searchTerm: "röd paprika",
            category: "Produce",
            amount: 75,
            unit: "g",
            microTags: ["Vit C", "Collagen", "Vit A"],
          },
          {
            id: "bo-spinach",
            foodId: "frozen-spinach",
            name: "Fryst hackad spenat",
            searchTerm: "fryst hackad spenat",
            category: "Frozen",
            amount: 63,
            unit: "g",
            microTags: ["Vit K1", "Folate", "Mg"],
          },
          {
            id: "bo-mushrooms",
            foodId: "mushrooms",
            name: "Champinjoner (mushrooms)",
            searchTerm: "champinjoner",
            category: "Produce",
            amount: 63,
            unit: "g",
            microTags: ["Copper", "Se", "B2/B5"],
          },
          {
            id: "bo-carrots",
            foodId: "carrots",
            name: "Morötter (grated carrot)",
            searchTerm: "morötter",
            category: "Produce",
            amount: 63,
            unit: "g",
            microTags: ["Beta-Carotene", "Vit A"],
          },
          {
            id: "bo-lentils",
            foodId: "red-lentils-drained",
            name: "Ekologiska röda linser (drained)",
            searchTerm: "ekologiska röda linser tetrapack",
            category: "Pantry",
            amount: 58,
            unit: "g",
            microTags: ["Folate", "Copper", "Prebiotic"],
          },
          {
            id: "bo-onion",
            foodId: "onion-garlic",
            name: "Gul lök & vitlök",
            searchTerm: "gul lök vitlök",
            category: "Produce",
            amount: 35,
            unit: "g",
            microTags: ["Inulin", "Sulfur"],
          },
          {
            id: "bo-seasoning",
            foodId: "oxfond-seasoning",
            name: "Oxfond, herbs & Jozo joderat salt",
            searchTerm: "oxfond jozo joderat salt",
            category: "Pantry",
            amount: 6,
            unit: "g",
            microTags: ["Iodine"],
          },
          {
            id: "bo-pasta",
            foodId: "fullkornspasta",
            name: "Fullkornspasta (dry)",
            searchTerm: "fullkornspasta",
            category: "Pantry",
            amount: 100,
            unit: "g",
            serveSide: true,
            microTags: ["Mn", "Mg", "B1", "Fiber"],
          },
          {
            id: "bo-pecorino",
            foodId: "pecorino",
            name: "Pecorino",
            searchTerm: "pecorino",
            category: "Dairy & eggs",
            amount: 15,
            unit: "g",
            serveSide: true,
            microTags: ["Calcium", "C15:0"],
          },
        ],
      },
      {
        id: "dinner-kvarg",
        time: "04:30",
        name: "Kvarg & Kefir Bowl",
        frequencyLabel: "2× / wk · Days off",
        kind: "meal",
        dinnerVariant: "kvarg",
        accent: "sage",
        prepTimeMin: 12,
        ingredients: [
          {
            id: "kv-kvarg",
            foodId: "kvarg-naturell",
            name: "Kvarg naturell 0.3%",
            searchTerm: "kvarg naturell 0.3%",
            category: "Dairy & eggs",
            amount: 500,
            unit: "g",
            microTags: ["60g Casein", "B2"],
          },
          {
            id: "kv-kefir",
            foodId: "kefir-naturell",
            name: "Kefir naturell 2.5%",
            searchTerm: "kefir naturell",
            category: "Dairy & eggs",
            amount: 500,
            unit: "g",
            microTags: ["Probiotics", "Ca", "Vit D"],
          },
          {
            id: "kv-walnuts",
            foodId: "walnuts",
            name: "Walnuts (2 handfuls)",
            searchTerm: "valnötter",
            category: "Pantry",
            amount: 50,
            unit: "g",
            microTags: ["Omega-3", "Copper", "Mn"],
          },
          {
            id: "kv-chia",
            foodId: "chia-seeds",
            name: "Chia seeds (1 tbsp)",
            searchTerm: "chiafrön",
            category: "Pantry",
            amount: 12,
            unit: "g",
            microTags: ["Fiber", "Omega-3", "Mg"],
          },
          {
            id: "kv-jam",
            foodId: "blueberry-jam",
            name: "Blueberry jam (1 tbsp)",
            searchTerm: "blåbärssylt",
            category: "Pantry",
            amount: 20,
            unit: "g",
            microTags: ["Berry carbs"],
          },
          {
            id: "kv-beet",
            foodId: "beetroot-juice",
            name: "Beetroot juice",
            searchTerm: "rödbetsjuice",
            category: "Produce",
            amount: 50,
            unit: "ml",
            microTags: ["Nitrates", "Folate"],
          },
        ],
      },
    ],
    eatenMealIds: [],
    skippedMealIds: [],
    takenSupplementIds: [],
    bologneseBatchPortions: 4,
    cookedSteps: [],
    restockPreset: "week-421",
    restockCounts: {
      bolognesePortions: 4,
      kvargBowls: 2,
      workSandwiches: 5,
      eggKesoMeals: 7,
      preGymShakes: 7,
    },
    packInfo: {},
    extras: [],
    checks: [],
  };
}
