import { useState } from "react";
import {
  Check,
  Clock3,
  ExternalLink,
  Flame,
  RotateCcw,
  ShoppingBasket,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import {
  coopSearch,
  displayAmount,
  resolveMealIngredients,
} from "../domain";
import { sumNutrition } from "../nutrition";
import {
  BOLOGNESE_STEPS,
  type BeefFat,
  type FoodScheduleData,
} from "../scheduleData";
import { Stepper } from "./Modals";
import { InlineTimer, MacroMiniBar } from "./Visuals";

export function BolognesePage({
  data,
  onSetPortions,
  onSetBeefFat,
  onToggleBakingSoda,
  onToggleStep,
  onResetCook,
  onShopPot,
}: {
  data: FoodScheduleData;
  onSetPortions: (portions: number) => void;
  onSetBeefFat: (fat: BeefFat) => void;
  onToggleBakingSoda: () => void;
  onToggleStep: (step: number) => void;
  onResetCook: () => void;
  onShopPot: () => void;
}) {
  const [preppedIds, setPreppedIds] = useState<string[]>([]);
  const meal = data.meals.find((m) => m.id === "dinner-bolognese");
  if (!meal) return null;

  const portions = data.bologneseBatchPortions;
  const resolved = resolveMealIngredients(meal, data);
  const perPortion = sumNutrition(resolved.map((r) => r.nutrition));

  const potIngredients = resolved.filter((i) => !i.serveSide);
  const serveIngredients = resolved.filter((i) => i.serveSide);
  const potWeightGrams = potIngredients.reduce(
    (sum, i) => sum + i.amount * portions,
    0,
  );
  // Simmering uncovered reduces raw pot weight by ~25% (~472g raw -> ~350g sauce/box)
  const perContainerGrams = Math.round((potWeightGrams / portions) * 0.75);
  const serveSummary = serveIngredients
    .map((i) => `${displayAmount(i.amount, i.unit)} ${i.name.replace(/\s*\(dry\)/i, "")}`)
    .join(" + ");

  function togglePrepped(id: string) {
    setPreppedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  return (
    <div className="page bolognese-page">
      <header className="page-heading">
        <div>
          <h1>{meal.name}</h1>
          <p className="page-meta">
            20-min Coop Sweden batch · ~{perContainerGrams}g sauce/box
            {portions === 5 ? " (3 fridge, 2 freezer)" : ""}
            {serveSummary ? ` + ${serveSummary}` : ""}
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
          <button type="button" className="secondary" onClick={onShopPot}>
            <ShoppingBasket size={17} /> Send pot to Coop List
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
            <strong>20 min total</strong>
            <span className="scale-sep">·</span>
            <span>~40% smaller volume (~545g plate) · Zero waste</span>
          </div>
          <div className="servings-control">
            <span>Batch portions</span>
            <Stepper
              value={portions}
              onChange={onSetPortions}
              label="Batch portions"
              min={1}
              max={12}
            />
          </div>
        </div>
        <MacroMiniBar nutrition={perPortion} />
      </section>

      <div className="bolo-columns">
        <section className="panel bolo-ingredients-panel">
          <div className="section-row">
            <h2>
              <UtensilsCrossed size={18} /> In the Pot ({portions} portions)
            </h2>
            {preppedIds.length > 0 && (
              <button
                type="button"
                className="text-button compact-btn"
                onClick={() => setPreppedIds([])}
              >
                <RotateCcw size={14} /> Clear checks
              </button>
            )}
          </div>

          <ul className="bolo-ing-list">
            {potIngredients.map((item) => {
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
            })}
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
                            ({displayAmount(item.amount * portions, item.unit)}{" "}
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
        </section>

        <section className="panel bolo-steps-panel">
          <div className="section-row">
            <h2>20-Minute Cook Mode</h2>
            {data.cookedSteps.length > 0 && (
              <button
                type="button"
                className="text-button compact-btn"
                onClick={onResetCook}
              >
                <RotateCcw size={14} /> Reset steps
              </button>
            )}
          </div>

          <ol className="cook-steps">
            {BOLOGNESE_STEPS.map((s) => {
              const done = data.cookedSteps.includes(s.step);
              const chips = s.chips.map((c) =>
                c === "1 kg nötfärs"
                  ? `1 kg ${data.daySettings.beefFat} nötfärs`
                  : c,
              );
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
                      onClick={() => onToggleStep(s.step)}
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
