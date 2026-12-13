import { useState } from "react";
import {
  Activity,
  ArrowLeftRight,
  Check,
  Clock3,
  ExternalLink,
  Flame,
  Info,
  RotateCcw,
  ShoppingBasket,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import {
  calcMainMealComparison,
  coopSearch,
  displayAmount,
  resolveMealIngredients,
  type ResolvedIngredient,
} from "../domain";
import { percentDV, sumNutrition } from "../nutrition";
import {
  BOLOGNESE_STEPS,
  LASAGNA_STEPS,
  type BeefFat,
  type DinnerMode,
  type FoodScheduleData,
  type MainMealVariant,
} from "../scheduleData";
import { Stepper } from "./Modals";
import { InlineTimer, MacroMiniBar } from "./Visuals";

function signedDelta(diff: number, suffix = ""): string {
  const rounded = Math.round(diff);
  if (rounded === 0) return `0${suffix}`;
  return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded)}${suffix}`;
}

export function MainMealPage({
  data,
  activeVariant,
  onSelectVariant,
  onSetDinnerMode,
  onSetPortions,
  onSetBeefFat,
  onToggleBakingSoda,
  onToggleStep,
  onResetCook,
  onShopBatch,
  onOpenNutrients,
}: {
  data: FoodScheduleData;
  activeVariant: MainMealVariant;
  onSelectVariant: (variant: MainMealVariant) => void;
  onSetDinnerMode: (mode: DinnerMode) => void;
  onSetPortions: (variant: MainMealVariant, portions: number) => void;
  onSetBeefFat: (fat: BeefFat) => void;
  onToggleBakingSoda: () => void;
  onToggleStep: (variant: MainMealVariant, step: number) => void;
  onResetCook: (variant: MainMealVariant) => void;
  onShopBatch: (variant: MainMealVariant) => void;
  onOpenNutrients: () => void;
}) {
  const [preppedByVariant, setPreppedByVariant] = useState<
    Record<MainMealVariant, string[]>
  >({ bolognese: [], lasagna: [] });

  const isLasagna = activeVariant === "lasagna";
  const mealId = isLasagna ? "dinner-lasagna" : "dinner-bolognese";
  const meal = data.meals.find((m) => m.id === mealId);
  if (!meal) return null;

  const preppedIds = preppedByVariant[activeVariant];
  const portions = isLasagna
    ? data.lasagnaBatchPortions
    : data.bologneseBatchPortions;
  const cookedSteps = isLasagna ? data.lasagnaCookedSteps : data.cookedSteps;
  const steps = isLasagna ? LASAGNA_STEPS : BOLOGNESE_STEPS;

  const resolved = resolveMealIngredients(meal, data);
  const perPortion = sumNutrition(resolved.map((r) => r.nutrition));
  const comparison = calcMainMealComparison(data, true);

  const otherVariant: MainMealVariant = isLasagna ? "bolognese" : "lasagna";
  const otherLabel = isLasagna ? "Compact Bolognese" : "Recomp Lasagna";
  const currentDay = isLasagna
    ? comparison.lasagnaDay
    : comparison.bologneseDay;
  const otherDay = isLasagna ? comparison.bologneseDay : comparison.lasagnaDay;
  const otherPortion = isLasagna
    ? comparison.bolognesePortion
    : comparison.lasagnaPortion;

  const currentVitEPct = percentDV(currentDay.planned.vitE, 15);
  const otherVitEPct = percentDV(otherDay.planned.vitE, 15);
  const currentCaPct = percentDV(currentDay.planned.calcium, 1000);
  const otherCaPct = percentDV(otherDay.planned.calcium, 1000);
  const currentFolatePct = percentDV(currentDay.planned.folate, 400);
  const otherFolatePct = percentDV(otherDay.planned.folate, 400);

  const isActiveTonight = data.daySettings.dinnerMode === activeVariant;

  // Weight estimates
  const potIngredients = resolved.filter((i) => !i.serveSide);
  const serveIngredients = resolved.filter((i) => i.serveSide);
  const potWeightGrams = potIngredients.reduce(
    (sum, i) => sum + i.amount * portions,
    0,
  );

  // Bolognese simmering reduces raw weight ~25%; Lasagna ragu reduces ~24%, 1L milk béchamel + squeezed spinach reduces ~20%, oven loss ~8%
  const perContainerGrams = isLasagna
    ? Math.round(
        (resolved
          .filter((i) => i.prepGroup === "ragu")
          .reduce((s, i) => s + i.amount, 0) *
          0.76 +
          resolved
            .filter((i) => i.prepGroup === "sauce")
            .reduce((s, i) => s + i.amount, 0) *
            0.78 +
          resolved
            .filter(
              (i) => i.prepGroup !== "ragu" && i.prepGroup !== "sauce",
            )
            .reduce((s, i) => s + i.amount, 0)) *
          0.92,
      )
    : Math.round((potWeightGrams / portions) * 0.75);

  const serveSummary = serveIngredients
    .map(
      (i) =>
        `${displayAmount(i.amount, i.unit)} ${i.name.replace(/\s*\(dry\)/i, "")}`,
    )
    .join(" + ");

  const raguIngredients = resolved.filter((i) => i.prepGroup === "ragu");
  const sauceIngredients = resolved.filter((i) => i.prepGroup === "sauce");
  const assembleIngredients = resolved.filter(
    (i) => i.prepGroup === "assemble" || (!i.prepGroup && !i.serveSide),
  );

  function togglePrepped(id: string) {
    setPreppedByVariant((prev) => {
      const list = prev[activeVariant];
      return {
        ...prev,
        [activeVariant]: list.includes(id)
          ? list.filter((x) => x !== id)
          : [...list, id],
      };
    });
  }

  function renderPrepRow(item: ResolvedIngredient) {
    const checked = preppedIds.includes(item.id);
    const scaledAmt = Math.round(item.amount * portions * 10) / 10;
    return (
      <li key={item.id} className={checked ? "is-checked" : ""}>
        <button
          type="button"
          className="bolo-ing-btn"
          aria-pressed={checked}
          onClick={() => togglePrepped(item.id)}
        >
          <span className={`mini-check ${checked ? "on" : ""}`}>
            {checked && <Check size={13} strokeWidth={3} />}
          </span>
          <div className="bolo-ing-info">
            <div className="bolo-ing-top">
              <strong>{item.name}</strong>
              <span className="bolo-ing-amt">
                {displayAmount(scaledAmt, item.unit)}
              </span>
            </div>
            {item.note && <p className="bolo-ing-note">{item.note}</p>}
            {item.microTags && (
              <div className="micro-role-chips">
                {item.microTags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            )}
          </div>
        </button>
        <a
          className="icon-button coop-mini-btn"
          href={coopSearch(item.searchTerm)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Search ${item.name} at Coop`}
        >
          <ExternalLink size={15} />
        </a>
      </li>
    );
  }

  return (
    <div className="page bolognese-page">
      <div className="main-meal-switcher-bar">
        <div
          className="segmented-control main-meal-tabs"
          role="group"
          aria-label="Choose main meal recipe"
        >
          <button
            type="button"
            className={!isLasagna ? "active" : ""}
            aria-pressed={!isLasagna}
            onClick={() => onSelectVariant("bolognese")}
          >
            Compact Bolognese <small>(5×)</small>
          </button>
          <button
            type="button"
            className={isLasagna ? "active" : ""}
            aria-pressed={isLasagna}
            onClick={() => onSelectVariant("lasagna")}
          >
            Recomp Lasagna <small>(6×)</small>
          </button>
        </div>

        {isActiveTonight ? (
          <span className="active-tonight-pill">
            <Check size={14} strokeWidth={2.6} /> Active for tonight’s 04:30
            dinner
          </span>
        ) : (
          <button
            type="button"
            className="use-tonight-btn"
            onClick={() => onSetDinnerMode(activeVariant)}
          >
            <ArrowLeftRight size={14} /> Use for tonight’s dinner
          </button>
        )}
      </div>

      <header className="page-heading">
        <div>
          <h1>{meal.name}</h1>
          <p className="page-meta">
            {isLasagna
              ? `55-min Coop Sweden tray bake · 30×22–25 cm oven dish · ~${perContainerGrams}g slice${portions === 6 ? " (3 fridge, 3 freezer)" : ""}`
              : `20-min Coop Sweden batch · ~${perContainerGrams}g sauce/box${portions === 5 ? " (3 fridge, 2 freezer)" : ""}${serveSummary ? ` + ${serveSummary}` : ""}`}
          </p>
        </div>

        <div className="bolognese-top-actions">
          <div
            className="segmented-control"
            role="group"
            aria-label="Beef fat percentage"
          >
            <button
              type="button"
              className={data.daySettings.beefFat === "12%" ? "active" : ""}
              aria-pressed={data.daySettings.beefFat === "12%"}
              onClick={() => onSetBeefFat("12%")}
            >
              12% Nötfärs
            </button>
            <button
              type="button"
              className={data.daySettings.beefFat === "10%" ? "active" : ""}
              aria-pressed={data.daySettings.beefFat === "10%"}
              onClick={() => onSetBeefFat("10%")}
            >
              10%
            </button>
            <button
              type="button"
              className={data.daySettings.beefFat === "5%" ? "active" : ""}
              aria-pressed={data.daySettings.beefFat === "5%"}
              onClick={() => onSetBeefFat("5%")}
            >
              5%
            </button>
          </div>
          <button
            type="button"
            className="secondary"
            onClick={() => onShopBatch(activeVariant)}
          >
            <ShoppingBasket size={17} />{" "}
            {isLasagna ? "Send tray to Coop List" : "Send pot to Coop List"}
          </button>
        </div>
      </header>

      <section className="bolo-hero-strip" aria-label="Per portion macros">
        <div className="bolo-macro-cards">
          <div className="bolo-stat">
            <span>Per Portion</span>
            <strong>
              <Flame size={17} /> {Math.round(perPortion.kcal)} kcal
            </strong>
          </div>
          <div className="bolo-stat stat-p">
            <span>Protein</span>
            <strong>{Math.round(perPortion.protein)}g</strong>
          </div>
          <div className="bolo-stat stat-c">
            <span>Carbs</span>
            <strong>
              {Math.round(perPortion.carbs)}g{" "}
              <small>({Math.round(perPortion.fiber)}g fiber)</small>
            </strong>
          </div>
          <div className="bolo-stat stat-f">
            <span>Fat</span>
            <strong>{Math.round(perPortion.fat)}g</strong>
          </div>
        </div>

        <div className="bolo-scale-bar">
          <div className="bolo-scale-left">
            <Clock3 size={16} />
            <strong>{isLasagna ? "55 min total" : "20 min total"}</strong>
            <span className="scale-sep">·</span>
            <span>
              {isLasagna
                ? `21/21 micros ≥80% DV · Full 1L milk + 400g spinach + ½ box sheets · Zero waste`
                : `Whole 500g pasta + 400g spinach + 300g carrot + 160g mushrooms · Zero waste`}
            </span>
          </div>
          <div className="servings-control">
            <span>{isLasagna ? "Tray slices" : "Batch portions"}</span>
            <Stepper
              value={portions}
              onChange={(val) => onSetPortions(activeVariant, val)}
              label={isLasagna ? "Tray slices" : "Batch portions"}
              min={1}
              max={12}
            />
          </div>
        </div>
        <MacroMiniBar nutrition={perPortion} />

        <div
          className="meal-compare-strip"
          aria-label={`Nutrition comparison versus ${otherLabel}`}
        >
          <div className="compare-head">
            <span className="compare-label">
              <ArrowLeftRight size={14} /> vs {otherLabel}
            </span>
            <div className="compare-actions">
              <button
                type="button"
                className="text-button compact-btn"
                onClick={() => onSelectVariant(otherVariant)}
              >
                Swap to {isLasagna ? "Bolognese" : "Lasagna"}
              </button>
              <button
                type="button"
                className="text-button compact-btn"
                onClick={() => {
                  onSetDinnerMode(activeVariant);
                  onOpenNutrients();
                }}
              >
                <Activity size={14} /> Compare all micros
              </button>
            </div>
          </div>
          <div className="compare-chips">
            <span className="cmp-chip">
              {signedDelta(perPortion.kcal - otherPortion.kcal, " kcal")}
            </span>
            <span
              className={`cmp-chip ${perPortion.protein >= otherPortion.protein ? "pos" : ""}`}
            >
              {signedDelta(perPortion.protein - otherPortion.protein, "g P")}
            </span>
            <span className="cmp-chip">
              {signedDelta(perPortion.carbs - otherPortion.carbs, "g C")}
            </span>
            <span className="cmp-chip">
              {signedDelta(perPortion.fat - otherPortion.fat, "g F")}
            </span>
            <span
              className={`cmp-chip ${currentVitEPct >= otherVitEPct ? "pos" : ""}`}
            >
              Vit E {signedDelta(currentVitEPct - otherVitEPct, "% DV")}
            </span>
            <span
              className={`cmp-chip ${currentCaPct >= otherCaPct ? "pos" : ""}`}
            >
              Calcium {signedDelta(currentCaPct - otherCaPct, "% DV")}
            </span>
            <span
              className={`cmp-chip ${currentFolatePct >= otherFolatePct ? "pos" : ""}`}
            >
              Folate {signedDelta(currentFolatePct - otherFolatePct, "% DV")}
            </span>
            <span
              className={`cmp-chip ${currentDay.microsHit80 >= otherDay.microsHit80 ? "pos" : ""}`}
            >
              Micros {currentDay.microsHit80}/{currentDay.microsTotal} vs{" "}
              {otherDay.microsHit80}/{otherDay.microsTotal}
            </span>
          </div>
        </div>
      </section>

      {isLasagna && (
        <section
          className="cheese-science-note"
          aria-label="10% cheese melting guide"
        >
          <Info size={17} />
          <div>
            <strong>Why Arla Protein Mild 10% + Pecorino works here:</strong>{" "}
            Dry-grated 10% cheese turns rubbery under direct oven heat. Whisking{" "}
            <strong>180g into the hot flour-thickened 1L milk béchamel</strong>{" "}
            (off-heat) uses gelatinized starch to keep it silky and glossy
            between layers with zero leftover milk, while baking{" "}
            <strong>covered with foil for 25 min</strong> melts the top 70g
            gently before <strong>Pecorino (31% fat)</strong> crisps into a
            golden crust for the final 8–10 min.
          </div>
        </section>
      )}

      <div className="bolo-columns">
        <section className="panel bolo-ingredients-panel">
          <div className="section-row">
            <h2>
              <UtensilsCrossed size={18} />{" "}
              {isLasagna
                ? `Tray Ingredients (${portions} slices)`
                : `In the Pot (${portions} portions)`}
            </h2>
            {preppedIds.length > 0 && (
              <button
                type="button"
                className="text-button compact-btn"
                onClick={() =>
                  setPreppedByVariant((prev) => ({
                    ...prev,
                    [activeVariant]: [],
                  }))
                }
              >
                <RotateCcw size={14} /> Clear checks
              </button>
            )}
          </div>

          {isLasagna ? (
            <>
              <div className="prep-group-block">
                <h3 className="prep-group-title">1. Beef & Lentil Ragù</h3>
                <ul className="bolo-ing-list">
                  {raguIngredients.map((item) => renderPrepRow(item))}
                </ul>
              </div>

              <div className="prep-group-block">
                <h3 className="prep-group-title">
                  2. 1L Milk Cheese-Béchamel & Spinach
                </h3>
                <ul className="bolo-ing-list">
                  {sauceIngredients.map((item) => renderPrepRow(item))}
                </ul>
              </div>

              <div className="prep-group-block">
                <h3 className="prep-group-title">
                  3. Pasta & Cheese Layers (30×22–25 cm Dish)
                </h3>
                <ul className="bolo-ing-list">
                  {assembleIngredients.map((item) => renderPrepRow(item))}
                </ul>
              </div>
            </>
          ) : (
            <>
              <ul className="bolo-ing-list">
                {potIngredients.map((item) => renderPrepRow(item))}
              </ul>

              <div className="serve-side-box">
                <h3>To Serve (per portion)</h3>
                <ul className="bolo-ing-list compact">
                  {serveIngredients.map((item) => (
                    <li key={item.id}>
                      <div className="bolo-serve-row">
                        <div className="bolo-ing-info">
                          <div className="bolo-ing-top">
                            <strong>{item.name}</strong>
                            <span className="bolo-ing-amt">
                              {displayAmount(item.amount, item.unit)} / portion
                              <small className="bolo-total-amt">
                                {" "}
                                (
                                {displayAmount(
                                  item.amount * portions,
                                  item.unit,
                                )}{" "}
                                total)
                              </small>
                            </span>
                          </div>
                          {item.note && (
                            <p className="bolo-ing-note">{item.note}</p>
                          )}
                          {item.microTags && (
                            <div className="micro-role-chips">
                              {item.microTags.map((tag) => (
                                <span key={tag}>{tag}</span>
                              ))}
                            </div>
                          )}
                        </div>
                        <a
                          className="icon-button coop-mini-btn"
                          href={coopSearch(item.searchTerm)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Search ${item.name} at Coop`}
                        >
                          <ExternalLink size={15} />
                        </a>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </section>

        <section className="panel bolo-steps-panel">
          <div className="section-row">
            <h2>
              {isLasagna ? "55-Minute Tray Bake Mode" : "20-Minute Cook Mode"}
            </h2>
            {cookedSteps.length > 0 && (
              <button
                type="button"
                className="text-button compact-btn"
                onClick={() => onResetCook(activeVariant)}
              >
                <RotateCcw size={14} /> Reset steps
              </button>
            )}
          </div>

          <ol className="cook-steps">
            {steps.map((s) => {
              const done = cookedSteps.includes(s.step);
              const chips = s.chips.map((c) => {
                if (c === "1 kg nötfärs")
                  return `1 kg ${data.daySettings.beefFat} nötfärs`;
                if (c === "800g nötfärs")
                  return `800g ${data.daySettings.beefFat} nötfärs`;
                return c;
              });
              return (
                <li
                  key={s.step}
                  className={`cook-step-card ${done ? "is-done" : ""}`}
                >
                  <div className="cook-step-head">
                    <button
                      type="button"
                      className={`step-circle ${done ? "done" : ""}`}
                      aria-label={`Complete step ${s.step}: ${s.title}`}
                      aria-pressed={done}
                      onClick={() => onToggleStep(activeVariant, s.step)}
                    >
                      {done ? <Check size={16} strokeWidth={3} /> : s.step}
                    </button>
                    <div className="step-title-col">
                      <h3>{s.title}</h3>
                    </div>
                    {s.timerSeconds > 0 && (
                      <InlineTimer seconds={s.timerSeconds} />
                    )}
                  </div>

                  <p className="step-action">{s.action}</p>

                  <div className="step-chips">
                    {chips.map((c) => (
                      <span key={c}>{c}</span>
                    ))}
                  </div>

                  {s.highlight && (
                    <div className="step-highlight">
                      <Sparkles size={14} /> {s.highlight}
                    </div>
                  )}

                  {s.optionalTip && (
                    <button
                      type="button"
                      className={`baking-soda-toggle ${data.daySettings.includeBakingSoda ? "active" : ""}`}
                      aria-pressed={data.daySettings.includeBakingSoda}
                      onClick={onToggleBakingSoda}
                    >
                      <span
                        className={`mini-check ${data.daySettings.includeBakingSoda ? "on" : ""}`}
                      >
                        {data.daySettings.includeBakingSoda && (
                          <Check size={11} strokeWidth={3} />
                        )}
                      </span>
                      <span>{s.optionalTip}</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </div>
  );
}
