import { useState } from "react";
import {
  ArrowLeftRight,
  ArrowRight,
  Briefcase,
  Check,
  ChefHat,
  ChevronDown,
  ChevronUp,
  Coffee,
  Droplets,
  Dumbbell,
  ExternalLink,
  Flame,
  Layers,
  Moon,
  Pencil,
  Pill,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Utensils,
} from "lucide-react";
import {
  calcDaySummary,
  coopSearch,
  displayAmount,
  type ResolvedMeal,
  type ResolvedSupplement,
} from "../domain";
import type {
  BeefFat,
  DinnerMode,
  FoodScheduleData,
  MainMealVariant,
  ScheduleIngredient,
} from "../scheduleData";
import {
  CircadianTimeline,
  InlineTimer,
  MacroCommandStrip,
  MacroMiniBar,
  SandwichStackDiagram,
} from "./Visuals";

export function SchedulePage({
  data,
  onSetDinnerMode,
  onToggleWorkDay,
  onSetBeefFat,
  onToggleSplitPreGym,
  onToggleBakingSoda,
  onToggleEaten,
  onToggleSkipMeal,
  onToggleSupplement,
  onResetDay,
  onEditIngredient,
  onAddIngredient,
  onOpenNutrients,
  onOpenMainMeal,
}: {
  data: FoodScheduleData;
  onSetDinnerMode: (mode: DinnerMode) => void;
  onToggleWorkDay: () => void;
  onSetBeefFat: (fat: BeefFat) => void;
  onToggleSplitPreGym: () => void;
  onToggleBakingSoda: () => void;
  onToggleEaten: (mealId: string) => void;
  onToggleSkipMeal: (mealId: string) => void;
  onToggleSupplement: (suppId: string) => void;
  onResetDay: () => void;
  onEditIngredient: (mealId: string, item: ScheduleIngredient) => void;
  onAddIngredient: (mealId: string) => void;
  onOpenNutrients: () => void;
  onOpenMainMeal: (variant: MainMealVariant) => void;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showSandwichGuide, setShowSandwichGuide] = useState(true);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const summary = calcDaySummary(data, false);
  const hasProgress =
    data.eatenMealIds.length > 0 || data.takenSupplementIds.length > 0;

  function jumpToMeal(mealId: string) {
    setHighlightedId(mealId);
    const el = document.getElementById(`meal-card-${mealId}`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => setHighlightedId(null), 1600);
  }

  function renderSupplements(mealId: string) {
    const slotSupps = summary.supplements.filter(
      (s) => s.targetSlotId === mealId,
    );
    if (!slotSupps.length) return null;

    return (
      <div className="meal-supps" aria-label="Supplements for this meal">
        <span className="supps-label">
          <Pill size={13} /> Supps
        </span>
        <div className="supps-pills">
          {slotSupps.map((supp: ResolvedSupplement) => {
            if (supp.status === "covered") {
              return (
                <span
                  key={supp.id}
                  className="supp-pill is-covered"
                  title={supp.displayReason}
                >
                  <ShieldCheck size={13} />
                  <strong>{supp.name}</strong>
                  <small>Covered</small>
                </span>
              );
            }
            return (
              <button
                key={supp.id}
                type="button"
                className={`supp-pill ${supp.taken ? "is-taken" : ""} ${supp.status === "optional" ? "is-optional" : ""}`}
                aria-pressed={supp.taken}
                onClick={() => onToggleSupplement(supp.id)}
                title={supp.displayReason}
              >
                <span className="supp-check">
                  {supp.taken && <Check size={11} strokeWidth={3} />}
                </span>
                <strong>{supp.name}</strong>
                <small>
                  {supp.status === "optional" ? "Optional" : supp.dose}
                </small>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  function renderMealCard(meal: ResolvedMeal) {
    if (meal.kind === "fasting") {
      return (
        <article
          key={meal.id}
          id={`meal-card-${meal.id}`}
          className={`timeline-row fasting-row ${highlightedId === meal.id ? "is-highlighted" : ""}`}
        >
          <div className="time-rail">
            <span className="time-stamp">{meal.time}</span>
            <span className="rail-line" />
          </div>
          <div className="meal-card fasting-card">
            <div className="fasting-content">
              <div className="fasting-title">
                <span className="fast-badge">Wake Up</span>
                <h2>{meal.name}</h2>
              </div>
              <div className="fasting-chips">
                <span className="info-chip">
                  <Droplets size={13} /> Water
                </span>
                <span className="info-chip">
                  <Coffee size={13} /> Black coffee
                </span>
                <span className="info-chip muted-chip">4h fast · 0 kcal</span>
              </div>
            </div>
          </div>
        </article>
      );
    }

    const isExpanded = expandedId === meal.id;
    const isBolognese = meal.id === "dinner-bolognese";
    const isLasagna = meal.id === "dinner-lasagna";
    const isBeefMain = isBolognese || isLasagna;
    const isKvarg = meal.id === "dinner-kvarg";
    const isWorkSandwich = meal.id === "work-sandwich";
    const isPreGym = meal.id === "pre-gym";

    return (
      <article
        key={meal.id}
        id={`meal-card-${meal.id}`}
        className={`timeline-row ${meal.eaten ? "is-eaten" : ""} ${!meal.active ? "is-skipped" : ""} ${highlightedId === meal.id ? "is-highlighted" : ""}`}
      >
        <div className="time-rail">
          <span className="time-stamp">{meal.time}</span>
          {isPreGym && data.daySettings.splitPreGym && (
            <span className="time-stamp sub-time">04:00</span>
          )}
          <span className="rail-line" />
        </div>

        <div className={`meal-card accent-${meal.accent}`}>
          <header className="meal-head">
            <button
              type="button"
              className={`eat-check ${meal.eaten ? "checked" : ""}`}
              disabled={!meal.active}
              aria-label={`Mark ${meal.name} as ${meal.eaten ? "not eaten" : "eaten"}`}
              aria-pressed={meal.eaten}
              onClick={() => onToggleEaten(meal.id)}
            >
              <Check size={20} strokeWidth={2.6} />
            </button>

            <div className="meal-title-block">
              <div className="meal-title-line">
                <h2>{meal.name}</h2>
                <span className="freq-tag">{meal.frequencyLabel}</span>
              </div>
            </div>

            <div className="meal-head-actions">
              {!isWorkSandwich && (
                <button
                  type="button"
                  className="chip-action"
                  onClick={() => onToggleSkipMeal(meal.id)}
                >
                  {meal.active ? "Skip" : "Restore"}
                </button>
              )}
              {isWorkSandwich && (
                <button
                  type="button"
                  className="chip-action"
                  onClick={onToggleWorkDay}
                >
                  {meal.active ? "Day off" : "Include"}
                </button>
              )}
              <button
                type="button"
                className="icon-button expand-btn"
                aria-label={`${isExpanded ? "Collapse" : "Expand"} ${meal.name} items`}
                aria-expanded={isExpanded}
                onClick={() => setExpandedId(isExpanded ? null : meal.id)}
              >
                {isExpanded ? (
                  <ChevronUp size={19} />
                ) : (
                  <ChevronDown size={19} />
                )}
              </button>
            </div>
          </header>

          <div className="meal-macro-strip">
            <span className="kcal-badge">
              <Flame size={13} /> {Math.round(meal.nutrition.kcal)} kcal
            </span>
            <span className="macro-pill pill-p">
              <strong>{Math.round(meal.nutrition.protein)}g</strong> P
            </span>
            <span className="macro-pill pill-c">
              <strong>{Math.round(meal.nutrition.carbs)}g</strong> C
            </span>
            <span className="macro-pill pill-f">
              <strong>{Math.round(meal.nutrition.fat)}g</strong> F
            </span>
            {meal.nutrition.fiber >= 4 && (
              <span className="macro-pill pill-fiber">
                {Math.round(meal.nutrition.fiber)}g fiber
              </span>
            )}
          </div>

          {meal.active ? (
            <>
              <MacroMiniBar nutrition={meal.nutrition} />

              {/* Context-specific visual controls (zero plain text walls!) */}
              {isWorkSandwich && (
                <div className="meal-visual-tools">
                  <button
                    type="button"
                    className={`tool-pill ${showSandwichGuide ? "active" : ""}`}
                    onClick={() => setShowSandwichGuide((s) => !s)}
                  >
                    <Layers size={14} /> Layer barrier guide
                  </button>
                  {showSandwichGuide && <SandwichStackDiagram />}
                </div>
              )}

              {isPreGym && (
                <div className="meal-visual-tools">
                  <div
                    className="mini-segment"
                    role="group"
                    aria-label="Pre-gym shake timing"
                  >
                    <button
                      type="button"
                      className={!data.daySettings.splitPreGym ? "active" : ""}
                      aria-pressed={!data.daySettings.splitPreGym}
                      onClick={() =>
                        data.daySettings.splitPreGym && onToggleSplitPreGym()
                      }
                    >
                      All at 02:30
                    </button>
                    <button
                      type="button"
                      className={data.daySettings.splitPreGym ? "active" : ""}
                      aria-pressed={data.daySettings.splitPreGym}
                      onClick={() =>
                        !data.daySettings.splitPreGym && onToggleSplitPreGym()
                      }
                    >
                      Split 02:30 + 04:00
                    </button>
                  </div>
                  {data.daySettings.splitPreGym && (
                    <div className="split-shake-grid">
                      <div className="split-box">
                        <span className="split-time">02:30 · Pre-Gym</span>
                        <strong>1 medium banana</strong>
                        <small>Light carb fuel · ~102 kcal · 26g C</small>
                      </div>
                      <div className="split-box">
                        <span className="split-time">04:00 · Post-Gym</span>
                        <strong>1 banana + 45g whey + 5g creatine</strong>
                        <small>Recovery shake · ~280 kcal · 36g P</small>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {isBeefMain && (
                <div className="meal-visual-tools bolognese-tools">
                  <div
                    className="mini-segment"
                    role="group"
                    aria-label="Beef fat percentage"
                  >
                    <button
                      type="button"
                      className={
                        data.daySettings.beefFat === "12%" ? "active" : ""
                      }
                      aria-pressed={data.daySettings.beefFat === "12%"}
                      onClick={() => onSetBeefFat("12%")}
                    >
                      12% Nötfärs
                    </button>
                    <button
                      type="button"
                      className={
                        data.daySettings.beefFat === "10%" ? "active" : ""
                      }
                      aria-pressed={data.daySettings.beefFat === "10%"}
                      onClick={() => onSetBeefFat("10%")}
                    >
                      10%
                    </button>
                    <button
                      type="button"
                      className={
                        data.daySettings.beefFat === "5%" ? "active" : ""
                      }
                      aria-pressed={data.daySettings.beefFat === "5%"}
                      onClick={() => onSetBeefFat("5%")}
                      title={
                        isLasagna
                          ? "5% Nötfärs (−75 kcal, −9g fat vs 12%)"
                          : "5% Nötfärs (−112 kcal, −14g fat vs 12%)"
                      }
                    >
                      5% lean
                    </button>
                  </div>
                  <button
                    type="button"
                    className={`tool-pill ${data.daySettings.includeBakingSoda ? "active" : ""}`}
                    aria-pressed={data.daySettings.includeBakingSoda}
                    onClick={onToggleBakingSoda}
                    title="Optional ¼ tsp baking soda neutralizes tomato acidity before 05:00 sleep"
                  >
                    <Sparkles size={14} /> ¼ tsp baking soda
                  </button>
                  <button
                    type="button"
                    className="tool-pill"
                    onClick={() =>
                      onSetDinnerMode(isLasagna ? "bolognese" : "lasagna")
                    }
                  >
                    <ArrowLeftRight size={14} /> Swap to{" "}
                    {isLasagna ? "Bolognese" : "Lasagna"}
                  </button>
                  <button
                    type="button"
                    className="cook-cta"
                    onClick={() =>
                      onOpenMainMeal(isLasagna ? "lasagna" : "bolognese")
                    }
                  >
                    <ChefHat size={15} />{" "}
                    {isLasagna ? "55-min Tray Bake" : "20-min Batch Cook"}{" "}
                    <ArrowRight size={14} />
                  </button>
                </div>
              )}

              {isKvarg && (
                <div className="meal-visual-tools kvarg-tools">
                  <InlineTimer seconds={600} label="Chia soak" />
                  <span className="info-chip">
                    Stir chia 10–15 min before bed
                  </span>
                </div>
              )}

              {/* Compact visual ingredient chips when collapsed, rich editable list when expanded */}
              {!isExpanded ? (
                <div className="ing-chip-grid">
                  {meal.resolvedIngredients.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="ing-chip"
                      onClick={() => onEditIngredient(meal.id, item)}
                      aria-label={`Edit ${item.name}`}
                    >
                      <span className="ing-amt">
                        {displayAmount(item.amount, item.unit)}
                      </span>
                      <span className="ing-label">{item.name}</span>
                      <span className="ing-kcal">
                        {Math.round(item.nutrition.kcal)}
                      </span>
                    </button>
                  ))}
                  <button
                    type="button"
                    className="ing-chip ing-add-chip"
                    onClick={() => onAddIngredient(meal.id)}
                  >
                    <Plus size={14} /> Add item
                  </button>
                </div>
              ) : (
                <div className="ing-expanded-list">
                  {meal.resolvedIngredients.map((item) => (
                    <div key={item.id} className="ing-detail-row">
                      <button
                        type="button"
                        className="ing-detail-main"
                        onClick={() => onEditIngredient(meal.id, item)}
                      >
                        <div className="ing-detail-top">
                          <strong>{item.name}</strong>
                          <span className="ing-detail-amt">
                            {displayAmount(item.amount, item.unit)}
                          </span>
                        </div>
                        <div className="ing-detail-bottom">
                          <span className="mini-macros">
                            {Math.round(item.nutrition.kcal)} kcal ·{" "}
                            {item.nutrition.protein.toFixed(1)}g P ·{" "}
                            {item.nutrition.carbs.toFixed(1)}g C ·{" "}
                            {item.nutrition.fat.toFixed(1)}g F
                          </span>
                          {item.microTags && item.microTags.length > 0 && (
                            <span className="tag-strip">
                              {item.microTags.slice(0, 3).map((t) => (
                                <em key={t}>{t}</em>
                              ))}
                            </span>
                          )}
                        </div>
                        <Pencil size={14} className="edit-pencil" />
                      </button>
                      <a
                        className="icon-button coop-mini-btn"
                        href={coopSearch(item.searchTerm)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Search ${item.name} on Coop`}
                      >
                        <ExternalLink size={15} />
                      </a>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="add-ingredient-inline"
                    onClick={() => onAddIngredient(meal.id)}
                  >
                    <Plus size={17} /> Add food to {meal.name}
                  </button>
                </div>
              )}

              {renderSupplements(meal.id)}
            </>
          ) : (
            <div className="skipped-banner">
              <span>
                Skipped today{" "}
                {isWorkSandwich ? "(Day Off — ~470 kcal lower)" : ""}
              </span>
            </div>
          )}
        </div>
      </article>
    );
  }

  const magTaken = data.takenSupplementIds.includes("magnesium");
  const dinnerId =
    data.daySettings.dinnerMode === "bolognese"
      ? "dinner-bolognese"
      : data.daySettings.dinnerMode === "lasagna"
        ? "dinner-lasagna"
        : "dinner-kvarg";
  const dinnerEaten = data.eatenMealIds.includes(dinnerId);

  return (
    <div className="page schedule-page">
      <header className="schedule-header">
        <div className="schedule-title-wrap">
          <h1>Food Schedule</h1>
          <div className="shift-sub-pills">
            <span className="sub-pill">
              <Moon size={13} /> Night Shift · 14:00–05:00
            </span>
            <span className="sub-pill">
              <Dumbbell size={13} /> 4–5× Lifting / wk
            </span>
          </div>
        </div>

        <div className="day-controls">
          <div
            className="segmented-control"
            role="group"
            aria-label="Tonight's dinner choice"
          >
            <button
              type="button"
              className={
                data.daySettings.dinnerMode === "bolognese" ? "active" : ""
              }
              aria-pressed={data.daySettings.dinnerMode === "bolognese"}
              onClick={() => onSetDinnerMode("bolognese")}
            >
              <Utensils size={14} /> Bolognese
            </button>
            <button
              type="button"
              className={
                data.daySettings.dinnerMode === "lasagna" ? "active" : ""
              }
              aria-pressed={data.daySettings.dinnerMode === "lasagna"}
              onClick={() => onSetDinnerMode("lasagna")}
            >
              <Layers size={14} /> Lasagna
            </button>
            <button
              type="button"
              className={
                data.daySettings.dinnerMode === "kvarg" ? "active" : ""
              }
              aria-pressed={data.daySettings.dinnerMode === "kvarg"}
              onClick={() => onSetDinnerMode("kvarg")}
            >
              <Sparkles size={14} /> Kvarg Bowl
            </button>
          </div>

          <button
            type="button"
            className={`shift-toggle ${data.daySettings.isWorkDay ? "is-work" : "is-off"}`}
            aria-pressed={data.daySettings.isWorkDay}
            onClick={onToggleWorkDay}
          >
            <Briefcase size={15} />
            <span>{data.daySettings.isWorkDay ? "Work Shift" : "Day Off"}</span>
          </button>

          {hasProgress && (
            <button
              type="button"
              className="reset-day-btn"
              onClick={onResetDay}
              aria-label="Reset today's eaten and supplement ticks"
            >
              <RotateCcw size={15} /> Reset day
            </button>
          )}
        </div>
      </header>

      <CircadianTimeline
        meals={summary.meals}
        splitPreGym={data.daySettings.splitPreGym}
        onSelectMeal={jumpToMeal}
      />

      <MacroCommandStrip
        planned={summary.planned}
        eaten={summary.eaten}
        targets={data.targets}
        microsHit80={summary.microsHit80}
        microsTotal={summary.microsTotal}
        eatenCount={summary.eatenMeals.length}
        totalMeals={summary.activeMeals.length}
        onOpenNutrients={onOpenNutrients}
      />

      <section className="meal-timeline" aria-label="Single-day eating schedule">
        {summary.meals.map((meal) => renderMealCard(meal))}

        <article className="timeline-row sleep-row">
          <div className="time-rail">
            <span className="time-stamp sleep-stamp">05:00</span>
          </div>
          <div className="sleep-card">
            <div className="sleep-left">
              <span className="sleep-icon">
                <Moon size={20} />
              </span>
              <div>
                <h2>Sleep & Recovery Window</h2>
                <small>05:00 – 14:00 · 8.5–9 hours</small>
              </div>
            </div>
            <div className="sleep-checks">
              <span className={`sleep-chip ${dinnerEaten ? "ready" : ""}`}>
                {dinnerEaten && <Check size={13} />} 04:30 Dinner
              </span>
              <span className={`sleep-chip ${magTaken ? "ready" : ""}`}>
                {magTaken && <Check size={13} />} Magnesium
              </span>
              {(data.daySettings.dinnerMode === "bolognese" ||
                data.daySettings.dinnerMode === "lasagna") &&
                data.daySettings.includeBakingSoda && (
                  <span className="sleep-chip ready">
                    <Check size={13} /> Low-acid sauce
                  </span>
                )}
            </div>
          </div>
        </article>
      </section>
    </div>
  );
}
