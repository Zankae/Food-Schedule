import type { NutritionTotals, Unit } from "./nutrition";

export type Availability = "unchecked" | "found" | "substitute";
export type DinnerMode = "bolognese" | "lasagna" | "kvarg";
export type MainMealVariant = "bolognese" | "lasagna";
export type BeefFat = "12%" | "10%" | "5%";
export type RestockPreset =
  | "week-521"
  | "week-lasagna"
  | "bolognese-pot"
  | "lasagna-tray"
  | "today"
  | "custom";
export type PrepGroup = "ragu" | "sauce" | "assemble" | "serve";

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
  /** Optional grouping in Main Meal prep lists (e.g. Lasagna ragu / sauce / assembly layers). */
  prepGroup?: PrepGroup;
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

export interface CookStep {
  step: number;
  title: string;
  timerSeconds: number;
  chips: string[];
  action: string;
  highlight?: string;
  optionalTip?: string;
}

export type BologneseStep = CookStep;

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
  lasagnaPortions: number;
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
  lasagnaBatchPortions: number;
  cookedSteps: number[];
  lasagnaCookedSteps: number[];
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
    title: "Sauté Veg",
    timerSeconds: 270,
    chips: [
      "1 tbsp EVOO (~13g)",
      "1 small onion",
      "1 whole bag (300g) pre-grated carrots",
      "1 can (160g drained) sliced mushrooms",
      "3 cloves garlic (last 30s)",
    ],
    action:
      "Heat 1 tbsp extra virgin olive oil over medium-high heat. Sauté chopped onion, the whole 300g bag of pre-grated carrots & drained sliced mushrooms 4 min, then garlic 30s.",
  },
  {
    step: 2,
    title: "Brown Beef",
    timerSeconds: 240,
    chips: ["1 kg nötfärs", "Break up finely"],
    action: "Add 1 kg beef to the pot and break it up until browned.",
  },
  {
    step: 3,
    title: "Simmer Mutti Base",
    timerSeconds: 660,
    chips: [
      "1 whole jar (400g) Mutti Tomatsås Basilika",
      "4 tbsp (~60g) Mutti Tomatpuré",
      "1–2 tbsp oxfond",
      "Oregano · Black pepper · Jozo salt",
    ],
    action:
      "Stir in the whole 400g jar of Mutti Tomatsås Basilika, 4 tbsp Mutti Tomatpuré, oxfond (or 1 bouillon cube), oregano & black pepper. Simmer uncovered 10–12 min. Taste before salting.",
  },
  {
    step: 4,
    title: "Wilt Full Spinach Bag & Paprika",
    timerSeconds: 300,
    chips: [
      "1 whole bag (400g) frozen spinach",
      "1 large (~200g) diced red bell pepper",
    ],
    action:
      "Stir in the whole 400g bag of frozen chopped spinach and diced red bell pepper for the final 5 minutes until wilted and thick.",
    highlight:
      "Full 400g spinach bag wilts down compactly · hits 20/21 micros ≥100% DV & 30g daily fiber",
    optionalTip:
      "Optional: stir in ¼ tsp baking soda at the end to neutralize tomato acidity before 05:00 sleep.",
  },
  {
    step: 5,
    title: "Portion & Serve (500g Pasta Pack)",
    timerSeconds: 0,
    chips: [
      "5 containers (~405g sauce)",
      "3 fridge · 2 freezer",
      "100g dry fullkornspasta (1×500g pack = 5 meals)",
      "15g Pecorino",
    ],
    action:
      "Divide into 5 containers: 3 in fridge, 2 in freezer. Boil 100g dry fullkornspasta per dinner (1 exact 500g packet across the 5 portions) and top with 15g grated Pecorino.",
  },
];

export const LASAGNA_STEPS: CookStep[] = [
  {
    step: 1,
    title: "Simmer Beef & Lentil Ragù",
    timerSeconds: 720,
    chips: [
      "1 tbsp EVOO (~13g)",
      "1 small onion + 3 cloves garlic",
      "1 bag (300g) carrots + 1 can (160g) sliced mushrooms",
      "800g nötfärs",
      "2 cans (800g) Mutti crushed tomatoes + 4 tbsp purée",
      "1 tetrapack (230g drained) red lentils",
      "1 large diced red bell pepper (off heat)",
    ],
    action:
      "Sauté onion, whole 300g bag pre-grated carrots & 160g drained canned mushrooms 4 min in EVOO, then garlic 30s. Brown 800g beef, stir in crushed tomatoes, Mutti purée, drained red lentils, 1 tbsp oxfond, oregano & pepper. Simmer uncovered 10–12 min until thick; fold in diced red bell pepper off heat.",
    optionalTip:
      "Optional: stir in ¼ tsp baking soda into the ragù to neutralize tomato acidity before 05:00 sleep.",
  },
  {
    step: 2,
    title: "Whisk 1L Milk Cheese-Béchamel",
    timerSeconds: 480,
    chips: [
      "1 whole 1L carton Mellanmjölk 1.5%",
      "1 dl (60g) Vetemjöl (wheat flour)",
      "1 dl (60g) Solroskärnor (blended smooth)",
      "180g grated Arla 10% (from ½ block)",
      "1 whole 400g bag frozen spinach (squeezed)",
      "Pinch nutmeg & black pepper",
    ],
    action:
      "Blitz 60g sunflower seeds with ~2 dl of the milk until smooth (or chop very finely). In a pot, whisk 1 dl (60g) flour with a splash of cold milk into a lump-free paste, then whisk in the rest of the 1L milk + sunflower milk. Simmer 4–5 min stirring until thick and glossy, season with nutmeg & pepper, take OFF heat, and stir in 180g grated Arla 10% cheese + squeezed-dry spinach (full 400g bag).",
    highlight:
      "Uses the whole 1L milk carton + whole 400g spinach bag · flour-thickened béchamel melts Arla 10% completely smooth & closes Vitamin E to 84% DV",
  },
  {
    step: 3,
    title: "Layer the 30×22–25 cm Dish",
    timerSeconds: 300,
    chips: [
      "Preheat oven 200°C",
      "½ box (250g) dry lasagneplattor (~12–14 sheets)",
      "Top: remaining 70g Arla 10% + 78g Pecorino",
    ],
    action:
      "Spread a thin layer of ragù on the base. Build 3 layers: dry lasagneplattor (exact half of a 500g box) → beef ragù → creamy spinach cheese-béchamel. Finish with béchamel on top, then scatter remaining 70g Arla 10% mixed with 78g finely grated Pecorino.",
  },
  {
    step: 4,
    title: "Bake Covered (Melt Gently)",
    timerSeconds: 1500,
    chips: ["200°C middle rack", "Tight foil lid", "25 min"],
    action:
      "Cover tightly with foil and bake 25 minutes. Trapped steam cooks the dry pasta sheets tender and melts the 10% protein cheese gently without drying it out.",
    highlight: "Foil-on first = tender pasta + soft melted 10% cheese",
  },
  {
    step: 5,
    title: "Uncover & Crisp Pecorino Crust",
    timerSeconds: 600,
    chips: ["Foil off", "200°C · 8–10 min", "Golden bubbling top"],
    action:
      "Remove foil and bake 8–10 minutes until bubbling and golden. The high-fat Pecorino (31%) browns into a salty, crisp crust over the soft Arla 10% cheese underneath.",
  },
  {
    step: 6,
    title: "Rest, Slice & Store (6 Portions)",
    timerSeconds: 900,
    chips: [
      "Rest 15 min before slicing",
      "3×2 grid = 6 slices (~545g each)",
      "3 fridge · 3 freezer",
    ],
    action:
      "Let rest 15 minutes so layers set cleanly. Slice into 6 equal portions: put 3 in the fridge and freeze 3 in airtight containers so nothing spoils. Reheat from thawed 3–4 min.",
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
    coveredReason: "Covered by beef on Bolognese / Lasagna day",
    nutrients: { zinc: 15 },
  },
  {
    id: "b-complex",
    name: "Vitamin B Complex",
    dose: "1 cap",
    defaultSlotId: "dinner",
    rule: "non-beef-only",
    shortReason: "Non-beef day — take with Kvarg bowl",
    coveredReason: "Covered by beef on Bolognese / Lasagna day",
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
    coveredReason: "Food already covers it (~4,000 mg)",
    nutrients: { potassium: 400 },
  },
];

export const RESTOCK_PRESETS: Record<
  Exclude<RestockPreset, "custom">,
  { label: string; sub: string; counts?: RestockCounts }
> = {
  "week-521": {
    label: "Weekly · Bolognese (5×)",
    sub: "5× Bolo (3 fridge, 2 freezer) · 2× Kvarg · 5× Work · 7× Daily",
    counts: {
      bolognesePortions: 5,
      lasagnaPortions: 0,
      kvargBowls: 2,
      workSandwiches: 5,
      eggKesoMeals: 7,
      preGymShakes: 7,
    },
  },
  "week-lasagna": {
    label: "Weekly · Lasagna (6×)",
    sub: "6× Lasagna (3 fridge, 3 freezer) · 2× Kvarg · 5× Work · 7× Daily",
    counts: {
      bolognesePortions: 0,
      lasagnaPortions: 6,
      kvargBowls: 2,
      workSandwiches: 5,
      eggKesoMeals: 7,
      preGymShakes: 7,
    },
  },
  "bolognese-pot": {
    label: "Bolognese Pot (5×)",
    sub: "1 zero-waste pot + pasta & Pecorino",
    counts: {
      bolognesePortions: 5,
      lasagnaPortions: 0,
      kvargBowls: 0,
      workSandwiches: 0,
      eggKesoMeals: 0,
      preGymShakes: 0,
    },
  },
  "lasagna-tray": {
    label: "Lasagna Tray (6×)",
    sub: "1 full 30×22–25 cm oven tray (3 fridge, 3 freezer)",
    counts: {
      bolognesePortions: 0,
      lasagnaPortions: 6,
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

export function createDefaultLasagnaMeal(): MealSlot {
  return {
    id: "dinner-lasagna",
    time: "04:30",
    name: "Recomp Lasagna",
    frequencyLabel: "6× tray · ⅙ of dish",
    kind: "meal",
    dinnerVariant: "lasagna",
    accent: "spruce",
    prepTimeMin: 55,
    ingredients: [
      {
        id: "la-beef",
        foodId: "notfars-12",
        name: "Nötfärs 12% (Swedish beef)",
        searchTerm: "nötfärs 12%",
        category: "Meat & fish",
        amount: 133.33,
        unit: "g",
        prepGroup: "ragu",
        note: "1 whole 800g Coop pack for the 6-slice tray",
        microTags: ["B12", "Heme Iron", "Zinc", "Se"],
      },
      {
        id: "la-oil",
        foodId: "olive-oil",
        name: "Extra virgin olive oil",
        searchTerm: "extra virgin olivolja",
        category: "Pantry",
        amount: 2.2,
        unit: "g",
        prepGroup: "ragu",
        note: "1 tbsp (~13g) for sautéing veg",
        microTags: ["Vit E", "A/E/K uptake"],
      },
      {
        id: "la-tomatoes",
        foodId: "crushed-tomatoes",
        name: "Mutti Krossade tomater",
        searchTerm: "mutti krossade tomater 400g",
        category: "Pantry",
        amount: 133.33,
        unit: "g",
        prepGroup: "ragu",
        note: "2 whole 400g cans — hydrates dry sheets cleanly",
        microTags: ["Lycopene", "K", "Vit C"],
      },
      {
        id: "la-puree",
        foodId: "mutti-tomatpure",
        name: "Mutti Tomatpuré Trippelkoncentrat",
        searchTerm: "mutti tomatpuré trippelkoncentrat",
        category: "Pantry",
        amount: 10,
        unit: "g",
        prepGroup: "ragu",
        note: "4 tbsp (60g) · 185g tube = 3 batches",
        microTags: ["Lycopene", "Copper"],
      },
      {
        id: "la-lentils",
        foodId: "red-lentils-drained",
        name: "Ekologiska röda linser (drained)",
        searchTerm: "ekologiska röda linser tetrapack",
        category: "Pantry",
        amount: 38.33,
        unit: "g",
        prepGroup: "ragu",
        note: "1 whole 380g tetrapack (230g drained) · prevents watery thaw",
        microTags: ["Folate", "Copper", "Fiber"],
      },
      {
        id: "la-carrots",
        foodId: "carrots",
        name: "Pre-grated carrots",
        searchTerm: "riven morot",
        category: "Produce",
        amount: 50,
        unit: "g",
        prepGroup: "ragu",
        note: "1 whole 300g Coop Morot Julienne bag · zero leftover",
        microTags: ["Beta-Carotene", "Vit A"],
      },
      {
        id: "la-mushrooms",
        foodId: "mushrooms-canned",
        name: "Sliced champinjoner (drained)",
        searchTerm: "skivade champinjoner konserv",
        category: "Pantry",
        amount: 26.66,
        unit: "g",
        prepGroup: "ragu",
        note: "1 whole can/jar (160g drained) · zero chopping",
        microTags: ["Copper", "Se", "B2/B5"],
      },
      {
        id: "la-pepper",
        foodId: "red-bell-pepper",
        name: "Röd paprika (red bell pepper)",
        searchTerm: "röd paprika",
        category: "Produce",
        amount: 33.33,
        unit: "g",
        prepGroup: "ragu",
        note: "1 large (~200g) · fold in off heat before baking",
        microTags: ["Vit C", "Collagen", "Vit A"],
      },
      {
        id: "la-onion",
        foodId: "onion-garlic",
        name: "Gul lök & vitlök",
        searchTerm: "gul lök vitlök",
        category: "Produce",
        amount: 16.66,
        unit: "g",
        prepGroup: "ragu",
        note: "1 small onion + 3 cloves garlic (~100g)",
        microTags: ["Inulin", "Sulfur"],
      },
      {
        id: "la-seasoning",
        foodId: "oxfond-seasoning",
        name: "Oxfond, oregano, nutmeg & Jozo salt",
        searchTerm: "oxfond jozo joderat salt",
        category: "Pantry",
        amount: 2.5,
        unit: "g",
        prepGroup: "ragu",
        note: "1 tbsp oxfond + pinch nutmeg/salt (cheese adds savoriness)",
        microTags: ["Iodine"],
      },
      {
        id: "la-milk",
        foodId: "milk-15",
        name: "Mellanmjölk 1.5%",
        searchTerm: "mellanmjölk 1 l",
        category: "Dairy & eggs",
        amount: 166.66,
        unit: "ml",
        prepGroup: "sauce",
        note: "1 whole 1L carton · zero leftover milk, full cheese-béchamel",
        microTags: ["Calcium", "Vit D", "Iodine"],
      },
      {
        id: "la-flour",
        foodId: "wheat-flour",
        name: "Vetemjöl (all-purpose flour)",
        searchTerm: "vetemjöl",
        category: "Pantry",
        amount: 10,
        unit: "g",
        prepGroup: "sauce",
        note: "1 dl (60g) pantry flour · thickens 1L milk & keeps Arla 10% glossy",
        microTags: ["Béchamel", "Selenium"],
      },
      {
        id: "la-spinach",
        foodId: "frozen-spinach",
        name: "Fryst hackad spenat",
        searchTerm: "fryst hackad spenat 400g",
        category: "Frozen",
        amount: 66.66,
        unit: "g",
        prepGroup: "sauce",
        note: "1 whole 400g bag thawed & squeezed dry · folded into cheese sauce",
        microTags: ["Vit K1", "Folate", "Mg"],
      },
      {
        id: "la-sunflower",
        foodId: "sunflower-seeds",
        name: "Solroskärnor (raw, blended smooth)",
        searchTerm: "solroskärnor",
        category: "Pantry",
        amount: 10,
        unit: "g",
        prepGroup: "sauce",
        note: "1 dl (60g) blitzed into 2 dl of the milk · creamy + closes Vit E gap!",
        microTags: ["Vit E", "Copper", "Mg", "B1"],
      },
      {
        id: "la-arla-cheese",
        foodId: "arla-protein-cheese-10",
        name: "Arla Protein Mild 10% cheese",
        searchTerm: "arla protein mild 10%",
        category: "Dairy & eggs",
        amount: 41.66,
        unit: "g",
        prepGroup: "assemble",
        note: "Exact ½ of 500g block (250g): 180g melted in béchamel + 70g on top",
        microTags: ["32.5g P/100g", "Calcium", "Zinc"],
      },
      {
        id: "la-pecorino",
        foodId: "pecorino",
        name: "Pecorino",
        searchTerm: "pecorino",
        category: "Dairy & eggs",
        amount: 13,
        unit: "g",
        prepGroup: "assemble",
        note: "78g (½ of 150g Coop wedge; + Egg & Keso = 1 wedge/wk) · golden crust",
        microTags: ["Calcium", "C15:0", "Golden crust"],
      },
      {
        id: "la-sheets",
        foodId: "lasagne-sheets",
        name: "Lasagneplattor (dry)",
        searchTerm: "lasagneplattor 500g",
        category: "Pantry",
        amount: 41.66,
        unit: "g",
        prepGroup: "assemble",
        note: "Exact ½ of 500g box (250g / ~12–14 sheets = 3 layers; 2 trays = 1 box)",
        microTags: ["Selenium", "Carbs", "No pre-boil"],
      },
    ],
  };
}

export function createDefaultBologneseMeal(): MealSlot {
  return {
    id: "dinner-bolognese",
    time: "04:30",
    name: "Compact Bolognese",
    frequencyLabel: "5× batch · ⅕ of pot",
    kind: "meal",
    dinnerVariant: "bolognese",
    accent: "spruce",
    prepTimeMin: 20,
    ingredients: [
      {
        id: "bo-beef",
        foodId: "notfars-12",
        name: "Nötfärs 12% (Swedish beef)",
        searchTerm: "nötfärs 12%",
        category: "Meat & fish",
        amount: 200,
        unit: "g",
        note: "1 kg full pack (or 2×500g) · 200g per portion",
        microTags: ["B12", "Heme Iron", "Zinc", "Se"],
      },
      {
        id: "bo-oil",
        foodId: "olive-oil",
        name: "Extra virgin olive oil",
        searchTerm: "extra virgin olivolja",
        category: "Pantry",
        amount: 2.6,
        unit: "g",
        note: "1 tbsp (13g) · Mutti sauce already has EVOO",
        microTags: ["Vit E", "A/E/K uptake"],
      },
      {
        id: "bo-tomato-sauce",
        foodId: "mutti-tomatsas-basilika",
        name: "Mutti Tomatsås Basilika",
        searchTerm: "mutti tomatsås basilika",
        category: "Pantry",
        amount: 80,
        unit: "g",
        note: "1 whole 400g jar (~30 kr) · zero waste",
        microTags: ["Lycopene", "Basil", "K"],
      },
      {
        id: "bo-puree",
        foodId: "mutti-tomatpure",
        name: "Mutti Tomatpuré Trippelkoncentrat",
        searchTerm: "mutti tomatpuré trippelkoncentrat",
        category: "Pantry",
        amount: 12,
        unit: "g",
        note: "4 tbsp (60g) · 185g tube = 3 batches",
        microTags: ["Lycopene", "Copper"],
      },
      {
        id: "bo-carrots",
        foodId: "carrots",
        name: "Pre-grated carrots",
        searchTerm: "riven morot",
        category: "Produce",
        amount: 60,
        unit: "g",
        note: "1 whole 300g Coop Morot Julienne bag · zero leftover",
        microTags: ["Beta-Carotene", "Vit A"],
      },
      {
        id: "bo-mushrooms",
        foodId: "mushrooms-canned",
        name: "Sliced champinjoner (drained)",
        searchTerm: "skivade champinjoner konserv",
        category: "Pantry",
        amount: 32,
        unit: "g",
        note: "1 whole can/jar (160g drained) · zero chopping",
        microTags: ["Copper", "Se", "B2/B5"],
      },
      {
        id: "bo-spinach",
        foodId: "frozen-spinach",
        name: "Fryst hackad spenat",
        searchTerm: "fryst hackad spenat 400g",
        category: "Frozen",
        amount: 80,
        unit: "g",
        note: "1 whole 400g bag · wilts compactly & hits 30g daily fiber",
        microTags: ["Vit K1", "Folate", "Mg"],
      },
      {
        id: "bo-pepper",
        foodId: "red-bell-pepper",
        name: "Röd paprika (red bell pepper)",
        searchTerm: "röd paprika",
        category: "Produce",
        amount: 40,
        unit: "g",
        note: "1 large (~200g) · add final 5 min",
        microTags: ["Vit C", "Collagen", "Vit A"],
      },
      {
        id: "bo-onion",
        foodId: "onion-garlic",
        name: "Gul lök & vitlök",
        searchTerm: "gul lök vitlök",
        category: "Produce",
        amount: 20,
        unit: "g",
        note: "1 small onion + 3 cloves garlic (~100g)",
        microTags: ["Inulin", "Sulfur"],
      },
      {
        id: "bo-seasoning",
        foodId: "oxfond-seasoning",
        name: "Oxfond, oregano, pepper & Jozo salt",
        searchTerm: "oxfond jozo joderat salt",
        category: "Pantry",
        amount: 5,
        unit: "g",
        note: "1–2 tbsp oxfond · taste before salting",
        microTags: ["Iodine"],
      },
      {
        id: "bo-pasta",
        foodId: "fullkornspasta",
        name: "Fullkornspasta (dry)",
        searchTerm: "fullkornspasta 500g",
        category: "Pantry",
        amount: 100,
        unit: "g",
        serveSide: true,
        note: "1 exact 500g pack across the 5 portions · zero leftover",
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
        note: "75g/batch (+ 70g Egg & Keso = 1 exact 150g Coop wedge/wk)",
        microTags: ["Calcium", "C15:0"],
      },
    ],
  };
}

export function createDefaultScheduleData(): FoodScheduleData {
  return {
    targets: {
      heightCm: 185,
      weightKg: 82,
      kcalMin: 2200,
      kcalMax: 2500,
      proteinMin: 155,
      proteinTarget: 180,
      fatMin: 65,
      fatMax: 85,
      fiberMin: 30,
    },
    daySettings: {
      dinnerMode: "bolognese",
      isWorkDay: true,
      beefFat: "12%",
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
            searchTerm: "bresaola 70g",
            category: "Meat & fish",
            amount: 35,
            unit: "g",
            note: "Exact ½ of 70g Coop pack",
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
            note: "⅕ of 500g block (1 whole block = 5 workdays)",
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
            note: "1×500g + 1×250g tub covers a full 7-day week",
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
            note: "14 eggs/wk (1×15-pack)",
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
            note: "70g/wk (+ Main Meal = 1 exact 150g Coop wedge)",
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
      createDefaultBologneseMeal(),
      createDefaultLasagnaMeal(),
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
            note: "1 whole 500g tub per bowl (or ½ of 1 kg Arla tub)",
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
            note: "Exact ½ of 1L carton (2 bowls = 1 empty carton)",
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
            note: "500 ml RÅ Rödbeta bottle (keeps 14 days opened)",
            microTags: ["Nitrates", "Folate"],
          },
        ],
      },
    ],
    eatenMealIds: [],
    skippedMealIds: [],
    takenSupplementIds: [],
    bologneseBatchPortions: 5,
    lasagnaBatchPortions: 6,
    cookedSteps: [],
    lasagnaCookedSteps: [],
    restockPreset: "week-521",
    restockCounts: {
      bolognesePortions: 5,
      lasagnaPortions: 0,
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
