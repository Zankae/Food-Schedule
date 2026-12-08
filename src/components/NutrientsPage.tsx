import { useState } from "react";
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Info,
  Pill,
  Scale,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  calcDaySummary,
  calcNutrientContributors,
} from "../domain";
import {
  dvStatus,
  formatNutrientValue,
  MICRONUTRIENT_META,
  percentDV,
  type MicroKey,
  type NutrientMeta,
} from "../nutrition";
import type { FoodScheduleData } from "../scheduleData";

export function NutrientsPage({ data }: { data: FoodScheduleData }) {
  const [includeSupps, setIncludeSupps] = useState(true);
  const [scope, setScope] = useState<"planned" | "eaten">("planned");
  const [expandedKey, setExpandedKey] = useState<MicroKey | null>(null);

  const summary = calcDaySummary(data, includeSupps);
  const totals = scope === "planned" ? summary.planned : summary.eaten;

  const vitamins = MICRONUTRIENT_META.filter((m) => m.group === "vitamin");
  const minerals = MICRONUTRIENT_META.filter((m) => m.group === "mineral");
  const tracked = MICRONUTRIENT_META.filter((m) => !m.isLimit);

  const hit100 = tracked.filter(
    (m) => percentDV(totals[m.key], m.rda) >= 100,
  ).length;
  const hit80 = tracked.filter(
    (m) => percentDV(totals[m.key], m.rda) >= 80,
  ).length;
  const gaps = tracked.filter((m) => percentDV(totals[m.key], m.rda) < 80);

  const znCuRatio =
    totals.copper > 0.05 ? totals.zinc / totals.copper : null;
  const kNaRatio =
    totals.sodium > 10 ? totals.potassium / totals.sodium : null;

  const scorePct = Math.round((hit80 / tracked.length) * 100);
  const r = 42;
  const circ = 2 * Math.PI * r;

  function renderNutrientCard(meta: NutrientMeta) {
    const val = totals[meta.key];
    const pct = percentDV(val, meta.rda);
    const status = dvStatus(pct, meta.isLimit);
    const open = expandedKey === meta.key;
    const contributors = open
      ? calcNutrientContributors(
          summary.meals,
          summary.supplements,
          meta.key,
          includeSupps,
          scope,
        )
      : [];

    return (
      <div
        key={meta.key}
        className={`nutrient-card status-${status} ${open ? "is-open" : ""}`}
      >
        <button
          type="button"
          className="nutrient-row-btn"
          aria-expanded={open}
          onClick={() => setExpandedKey(open ? null : meta.key)}
        >
          <div className="nutrient-head">
            <span className={`nutrient-sym sym-${status}`}>{meta.short}</span>
            <div className="nutrient-titles">
              <strong>{meta.name}</strong>
              <small>{meta.role}</small>
            </div>
            <div className="nutrient-readout">
              <strong>{formatNutrientValue(val, meta.unit)}</strong>
              <span className={`pct-badge pct-${status}`}>
                {pct}% {meta.isLimit ? "limit" : "DV"}
              </span>
            </div>
            <span className="chevron-hint">
              {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </span>
          </div>

          <div className="nutrient-bar-track">
            <div
              className={`nutrient-bar-fill fill-${status}`}
              style={{ width: `${Math.min(100, pct)}%` }}
            />
            {!meta.isLimit && (
              <span className="dv-100-tick" style={{ left: "100%" }} />
            )}
          </div>
          <div className="nutrient-foot">
            <span>
              Target: {formatNutrientValue(meta.rda, meta.unit)}
              {meta.isLimit ? " max" : "/day"}
            </span>
            {pct > 100 && !meta.isLimit && (
              <span className="surplus-note">Covered ({pct}%)</span>
            )}
          </div>
        </button>

        {open && (
          <div className="contributors-panel">
            <div className="contributors-title">Top sources today</div>
            {contributors.length === 0 ? (
              <p className="muted small-empty">
                No {scope === "eaten" ? "eaten " : ""}sources yet.
              </p>
            ) : (
              <ul className="contributors-list">
                {contributors.map((c) => (
                  <li key={c.id}>
                    <div className="contrib-top">
                      <span>
                        <strong>{c.label}</strong>
                        <small>{c.source}</small>
                      </span>
                      <span className="contrib-val">
                        {formatNutrientValue(c.value, meta.unit)} ({c.sharePct}%)
                      </span>
                    </div>
                    <div className="contrib-bar">
                      <span style={{ width: `${c.sharePct}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="page nutrients-page">
      <header className="page-heading">
        <div>
          <h1>Vitamins, Minerals & Macros</h1>
          <p className="page-meta">
            Calculated live for{" "}
            <strong>
              {data.daySettings.dinnerMode === "bolognese"
                ? `Bolognese (${data.daySettings.beefFat} beef)`
                : "Kvarg Bowl"}
            </strong>{" "}
            · {data.daySettings.isWorkDay ? "Work Shift" : "Day Off"}
          </p>
        </div>

        <div className="nutrients-controls">
          <div
            className="segmented-control"
            role="group"
            aria-label="Include supplements toggle"
          >
            <button
              type="button"
              className={!includeSupps ? "active" : ""}
              aria-pressed={!includeSupps}
              onClick={() => setIncludeSupps(false)}
            >
              Food Only
            </button>
            <button
              type="button"
              className={includeSupps ? "active" : ""}
              aria-pressed={includeSupps}
              onClick={() => setIncludeSupps(true)}
            >
              <Pill size={14} /> + Supplements
            </button>
          </div>

          <div
            className="segmented-control"
            role="group"
            aria-label="Planned versus eaten intake"
          >
            <button
              type="button"
              className={scope === "planned" ? "active" : ""}
              aria-pressed={scope === "planned"}
              onClick={() => setScope("planned")}
            >
              Full Day
            </button>
            <button
              type="button"
              className={scope === "eaten" ? "active" : ""}
              aria-pressed={scope === "eaten"}
              onClick={() => setScope("eaten")}
            >
              Eaten ({summary.eatenMeals.length})
            </button>
          </div>
        </div>
      </header>

      <section className="nutrients-hero" aria-label="Micronutrient overview">
        <div className="coverage-ring-card">
          <div className="mini-ring-wrap">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r={r} className="ring-track" />
              <circle
                cx="50"
                cy="50"
                r={r}
                className="ring-eaten"
                strokeDasharray={`${(scorePct / 100) * circ} ${circ}`}
              />
            </svg>
            <div className="mini-ring-text">
              <strong>
                {hit80}/{tracked.length}
              </strong>
              <small>≥80% DV</small>
            </div>
          </div>
          <div className="coverage-copy">
            <h2>Daily Coverage</h2>
            <div className="coverage-pills">
              <span className="cov-pill optimal">
                <ShieldCheck size={14} /> {hit100} at 100%+
              </span>
              {gaps.length > 0 ? (
                <span className="cov-pill warn">
                  Watch:{" "}
                  {gaps
                    .slice(0, 3)
                    .map((g) => g.short)
                    .join(", ")}
                </span>
              ) : (
                <span className="cov-pill optimal">
                  <Sparkles size={14} /> Zero gaps
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="ratio-cards">
          <div className="ratio-card">
            <span className="ratio-label">
              <Scale size={14} /> Zinc : Copper
            </span>
            <strong>
              {znCuRatio !== null ? `${znCuRatio.toFixed(1)} : 1` : "—"}
            </strong>
            <small
              className={
                znCuRatio && znCuRatio >= 6 && znCuRatio <= 16
                  ? "ratio-ok"
                  : "ratio-warn"
              }
            >
              {znCuRatio && znCuRatio >= 6 && znCuRatio <= 16
                ? "Balanced (target 8–15:1)"
                : "Target 8–15:1"}
            </small>
          </div>

          <div className="ratio-card">
            <span className="ratio-label">
              <Activity size={14} /> Potassium : Sodium
            </span>
            <strong>
              {kNaRatio !== null ? `${kNaRatio.toFixed(2)} : 1` : "—"}
            </strong>
            <small className={kNaRatio && kNaRatio >= 1 ? "ratio-ok" : "ratio-warn"}>
              {Math.round(totals.potassium).toLocaleString("en-GB")} mg K
            </small>
          </div>

          <div className="ratio-card">
            <span className="ratio-label">Protein Density</span>
            <strong>
              {(totals.protein / data.targets.weightKg).toFixed(2)} g/kg
            </strong>
            <small className="ratio-ok">
              {Math.round(totals.protein)}g / {data.targets.weightKg} kg
            </small>
          </div>

          <div className="ratio-card">
            <span className="ratio-label">Fiber & Omega-3</span>
            <strong>
              {Math.round(totals.fiber)}g · {totals.omega3.toFixed(1)}g
            </strong>
            <small className={totals.fiber >= data.targets.fiberMin ? "ratio-ok" : "ratio-warn"}>
              Sat fat: {Math.round(totals.saturatedFat)}g
            </small>
          </div>
        </div>
      </section>

      <section className="nutrient-section">
        <div className="section-header-line">
          <h2>Vitamins</h2>
          <span className="section-badge">
            Tap any bar to see top food sources
          </span>
        </div>
        <div className="nutrient-grid">
          {vitamins.map((meta) => renderNutrientCard(meta))}
        </div>
      </section>

      <section className="nutrient-section">
        <div className="section-header-line">
          <h2>Minerals & Electrolytes</h2>
          <span className="section-badge">10 essential minerals</span>
        </div>
        <div className="nutrient-grid">
          {minerals.map((meta) => renderNutrientCard(meta))}
        </div>
      </section>

      <footer className="estimate-footnote">
        <Info size={15} />
        <span>
          Estimates calculated per gram from Livsmedelsverket Sweden & USDA
          FoodData Central profiles. Tap any item on Today to adjust grams and
          recalculate live.
        </span>
      </footer>
    </div>
  );
}
