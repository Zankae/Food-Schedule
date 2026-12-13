import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  Clock,
  Moon,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Timer,
} from "lucide-react";
import type { NutritionTotals } from "../nutrition";
import {
  getShiftClockState,
  timeToShiftMinutes,
  type ResolvedMeal,
} from "../domain";
import { SANDWICH_LAYERS, type UserTargets } from "../scheduleData";

export function MacroMiniBar({ nutrition }: { nutrition: NutritionTotals }) {
  const pCal = nutrition.protein * 4;
  const cCal = nutrition.carbs * 4;
  const fCal = nutrition.fat * 9;
  const sum = pCal + cCal + fCal || 1;
  return (
    <div
      className="macro-mini-bar"
      aria-label={`Macro split: ${Math.round((pCal / sum) * 100)}% protein, ${Math.round((cCal / sum) * 100)}% carbs, ${Math.round((fCal / sum) * 100)}% fat`}
    >
      <span
        className="seg-p"
        style={{ width: `${(pCal / sum) * 100}%` }}
      />
      <span
        className="seg-c"
        style={{ width: `${(cCal / sum) * 100}%` }}
      />
      <span
        className="seg-f"
        style={{ width: `${(fCal / sum) * 100}%` }}
      />
    </div>
  );
}

export function CircadianTimeline({
  meals,
  splitPreGym,
  onSelectMeal,
}: {
  meals: ResolvedMeal[];
  splitPreGym: boolean;
  onSelectMeal: (mealId: string) => void;
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(id);
  }, []);

  const activeSlots = meals
    .filter((m) => m.active && m.kind === "meal")
    .flatMap((m) =>
      m.id === "pre-gym" && splitPreGym
        ? [
            { id: m.id, time: "02:30", name: "Pre-Gym Banana" },
            { id: m.id, time: "04:00", name: "Post-Gym Whey" },
          ]
        : [{ id: m.id, time: m.time, name: m.name }],
    );

  const clock = getShiftClockState(now, activeSlots);

  // Build timeline pins along 0..1440 min (14:00 -> 14:00 next day)
  const pins = meals.flatMap((meal) => {
    if (meal.id === "pre-gym" && splitPreGym) {
      return [
        {
          key: `${meal.id}-pre`,
          mealId: meal.id,
          time: "02:30",
          short: "Pre",
          offset: timeToShiftMinutes("02:30"),
          active: meal.active,
          eaten: meal.eaten,
          kind: meal.kind,
        },
        {
          key: `${meal.id}-post`,
          mealId: meal.id,
          time: "04:00",
          short: "Post",
          offset: timeToShiftMinutes("04:00"),
          active: meal.active,
          eaten: meal.eaten,
          kind: meal.kind,
        },
      ];
    }
    const shortMap: Record<string, string> = {
      wake: "Wake",
      "work-sandwich": "Work",
      "egg-keso": "Eggs",
      "pre-gym": "Gym",
      "dinner-bolognese": "Bolo",
      "dinner-lasagna": "Lasagna",
      "dinner-kvarg": "Kvarg",
    };
    return [
      {
        key: meal.id,
        mealId: meal.id,
        time: meal.time,
        short: shortMap[meal.id] ?? meal.name.slice(0, 6),
        offset: timeToShiftMinutes(meal.time),
        active: meal.active,
        eaten: meal.eaten,
        kind: meal.kind,
      },
    ];
  });

  const nowPct = (clock.currentOffsetMin / 1440) * 100;
  // Waking: 0..900 (62.5%), Fasting: 0..240 (16.67%), Sleep: 900..1440 (37.5%)
  const fastWidthPct = (240 / 1440) * 100;
  const feedWidthPct = (660 / 1440) * 100;
  const sleepWidthPct = (540 / 1440) * 100;

  return (
    <section className="circadian-card" aria-label="24-hour night-shift cycle">
      <div className="circadian-head">
        <div className="circadian-phase">
          {clock.phase === "sleep" ? (
            <Moon size={16} />
          ) : (
            <Sun size={16} />
          )}
          <strong>
            {clock.phase === "sleep"
              ? "Sleep Window"
              : clock.phase === "fasting"
                ? "Fasting Window"
                : "Feeding Window"}
          </strong>
          <span className="clock-pill">
            <Clock size={13} /> {clock.nowLabel}
          </span>
        </div>
        <button
          type="button"
          className="next-meal-chip"
          onClick={() => clock.nextMealId && onSelectMeal(clock.nextMealId)}
        >
          <span>Next:</span>
          <strong>{clock.nextLabel}</strong>
          <small>{clock.countdownLabel}</small>
        </button>
      </div>

      <div className="circadian-track-wrap">
        <div className="circadian-track" role="presentation">
          <div
            className="zone-fast"
            style={{ width: `${fastWidthPct}%` }}
            title="14:00–18:00 Fasting"
          >
            <span>Fast</span>
          </div>
          <div
            className="zone-feed"
            style={{ width: `${feedWidthPct}%` }}
            title="18:00–05:00 Feeding & Training"
          >
            <span className="zone-full">Feeding & Lifting</span>
            <span className="zone-short" aria-hidden="true">
              Feed & Lift
            </span>
          </div>
          <div
            className="zone-sleep"
            style={{ width: `${sleepWidthPct}%` }}
            title="05:00–14:00 Sleep (8.5–9h)"
          >
            <Moon size={12} />
            <span className="zone-full">Sleep 05:00–14:00</span>
            <span className="zone-short" aria-hidden="true">
              Sleep
            </span>
          </div>
          {pins.map((pin) => {
            const left = (pin.offset / 1440) * 100;
            return (
              <span
                key={`dot-${pin.key}`}
                className={`track-dot ${pin.eaten ? "is-eaten" : ""} ${!pin.active ? "is-skipped" : ""}`}
                style={{ left: `${Math.min(98, Math.max(1.5, left))}%` }}
                aria-hidden="true"
              />
            );
          })}
          <div
            className="now-needle"
            style={{ left: `${Math.min(99, Math.max(1, nowPct))}%` }}
            title={`Current time ${clock.nowLabel}`}
          />
        </div>

        <div className="circadian-rail" role="list">
          {pins.map((pin) => (
            <button
              key={pin.key}
              type="button"
              className={`rail-pill ${pin.eaten ? "is-eaten" : ""} ${!pin.active ? "is-skipped" : ""} ${pin.kind === "fasting" ? "is-fast" : ""}`}
              onClick={() => onSelectMeal(pin.mealId)}
              aria-label={`Jump to ${pin.time} ${pin.short}`}
            >
              <span className="pin-dot">
                {pin.eaten && <Check size={9} strokeWidth={3} />}
              </span>
              <span className="pin-time">{pin.time}</span>
              <span className="pin-label">{pin.short}</span>
            </button>
          ))}
          <span className="rail-pill is-sleep-edge" aria-hidden="true">
            <span className="pin-dot sleep-dot" />
            <span className="pin-time">05:00</span>
            <span className="pin-label">Bed</span>
          </span>
        </div>
      </div>
    </section>
  );
}

export function MacroCommandStrip({
  planned,
  eaten,
  targets,
  microsHit80,
  microsTotal,
  eatenCount,
  totalMeals,
  onOpenNutrients,
}: {
  planned: NutritionTotals;
  eaten: NutritionTotals;
  targets: UserTargets;
  microsHit80: number;
  microsTotal: number;
  eatenCount: number;
  totalMeals: number;
  onOpenNutrients: () => void;
}) {
  const maxCal = Math.max(targets.kcalMax * 1.15, planned.kcal * 1.05, 3000);
  const r = 68;
  const circ = 2 * Math.PI * r;
  const plannedRatio = Math.min(1, planned.kcal / maxCal);
  const eatenRatio = Math.min(1, eaten.kcal / maxCal);

  // Target band arc
  const minArcOffset = (targets.kcalMin / maxCal) * circ;
  const bandLen = ((targets.kcalMax - targets.kcalMin) / maxCal) * circ;

  const calStatus =
    planned.kcal >= targets.kcalMin - 80 && planned.kcal <= targets.kcalMax + 80
      ? { label: "In recomp target", tone: "optimal" }
      : planned.kcal < targets.kcalMin - 80
        ? { label: "Day-off deficit", tone: "deficit" }
        : { label: "Above target", tone: "high" };

  const pCal = planned.protein * 4;
  const cCal = planned.carbs * 4;
  const fCal = planned.fat * 9;
  const totalMacroCal = pCal + cCal + fCal || 1;
  const pPct = Math.round((pCal / totalMacroCal) * 100);
  const cPct = Math.round((cCal / totalMacroCal) * 100);
  const fPct = Math.max(0, 100 - pPct - cPct);

  const proteinMax = Math.max(220, targets.proteinTarget * 1.25, planned.protein);
  const carbsMax = Math.max(280, planned.carbs * 1.15);
  const fatMax = Math.max(105, targets.fatMax * 1.25, planned.fat);

  return (
    <section className="macro-command" aria-label="Daily nutrition summary">
      <div className="calorie-ring-block">
        <div className="calorie-ring-wrap">
          <svg
            viewBox="0 0 164 164"
            className="calorie-ring-svg"
            aria-hidden="true"
          >
            <circle cx="82" cy="82" r={r} className="ring-track" />
            <circle
              cx="82"
              cy="82"
              r={r}
              className="ring-target-band"
              strokeDasharray={`${bandLen} ${circ - bandLen}`}
              strokeDashoffset={-minArcOffset}
            />
            <circle
              cx="82"
              cy="82"
              r={r}
              className="ring-planned"
              strokeDasharray={`${plannedRatio * circ} ${circ}`}
            />
            {eaten.kcal > 0 && (
              <circle
                cx="82"
                cy="82"
                r={r}
                className="ring-eaten"
                strokeDasharray={`${eatenRatio * circ} ${circ}`}
              />
            )}
          </svg>
          <div className="calorie-ring-center">
            <span className="ring-eyebrow">Day Total</span>
            <strong className="ring-kcal">
              {Math.round(planned.kcal).toLocaleString("en-GB")}
            </strong>
            <span className="ring-unit">kcal</span>
            {eaten.kcal > 0 && (
              <span className="ring-eaten-badge">
                {Math.round(eaten.kcal)} eaten
              </span>
            )}
          </div>
        </div>
        <div className="ring-meta-row">
          <span className={`target-chip ${calStatus.tone}`}>
            {calStatus.label}
          </span>
          <span className="ring-range-text">
            Goal {targets.kcalMin.toLocaleString("en-GB")}–
            {targets.kcalMax.toLocaleString("en-GB")}
          </span>
        </div>
      </div>

      <div className="macro-gauges-block">
        <div className="macro-gauges-header">
          <div className="meals-done-pill">
            <Check size={14} />
            <strong>
              {eatenCount} / {totalMeals}
            </strong>
            <span>meals eaten</span>
          </div>
          <span className="profile-pill">
            {targets.heightCm} cm · {targets.weightKg} kg ·{" "}
            <strong>{(planned.protein / targets.weightKg).toFixed(1)} g/kg P</strong>
          </span>
        </div>

        <div className="gauge-grid">
          <div className="gauge-row">
            <div className="gauge-top">
              <span className="gauge-name">
                <i className="dot-p" /> Protein
              </span>
              <span className="gauge-nums">
                {eaten.protein > 0 && (
                  <em className="eaten-inline">{Math.round(eaten.protein)}g / </em>
                )}
                <strong>{Math.round(planned.protein)}g</strong>
                <small>
                  {" "}
                  · goal {targets.proteinMin}–{targets.proteinTarget}g+
                </small>
              </span>
            </div>
            <div className="gauge-bar">
              <div
                className="gauge-planned bar-p"
                style={{
                  width: `${Math.min(100, (planned.protein / proteinMax) * 100)}%`,
                }}
              />
              <div
                className="gauge-eaten bar-p-solid"
                style={{
                  width: `${Math.min(100, (eaten.protein / proteinMax) * 100)}%`,
                }}
              />
              <span
                className="gauge-tick"
                style={{ left: `${(targets.proteinMin / proteinMax) * 100}%` }}
                title={`Min ${targets.proteinMin}g`}
              />
              <span
                className="gauge-tick"
                style={{
                  left: `${(targets.proteinTarget / proteinMax) * 100}%`,
                }}
                title={`Target ${targets.proteinTarget}g`}
              />
            </div>
          </div>

          <div className="gauge-row">
            <div className="gauge-top">
              <span className="gauge-name">
                <i className="dot-c" /> Carbs
              </span>
              <span className="gauge-nums">
                {eaten.carbs > 0 && (
                  <em className="eaten-inline">{Math.round(eaten.carbs)}g / </em>
                )}
                <strong>{Math.round(planned.carbs)}g</strong>
                <small> · {Math.round(planned.fiber)}g fiber</small>
              </span>
            </div>
            <div className="gauge-bar">
              <div
                className="gauge-planned bar-c"
                style={{
                  width: `${Math.min(100, (planned.carbs / carbsMax) * 100)}%`,
                }}
              />
              <div
                className="gauge-eaten bar-c-solid"
                style={{
                  width: `${Math.min(100, (eaten.carbs / carbsMax) * 100)}%`,
                }}
              />
            </div>
          </div>

          <div className="gauge-row">
            <div className="gauge-top">
              <span className="gauge-name">
                <i className="dot-f" /> Fat
              </span>
              <span className="gauge-nums">
                {eaten.fat > 0 && (
                  <em className="eaten-inline">{Math.round(eaten.fat)}g / </em>
                )}
                <strong>{Math.round(planned.fat)}g</strong>
                <small>
                  {" "}
                  · goal {targets.fatMin}–{targets.fatMax}g
                </small>
              </span>
            </div>
            <div className="gauge-bar">
              <span
                className="gauge-zone"
                style={{
                  left: `${(targets.fatMin / fatMax) * 100}%`,
                  width: `${((targets.fatMax - targets.fatMin) / fatMax) * 100}%`,
                }}
                title={`Target zone ${targets.fatMin}–${targets.fatMax}g`}
              />
              <div
                className="gauge-planned bar-f"
                style={{
                  width: `${Math.min(100, (planned.fat / fatMax) * 100)}%`,
                }}
              />
              <div
                className="gauge-eaten bar-f-solid"
                style={{
                  width: `${Math.min(100, (eaten.fat / fatMax) * 100)}%`,
                }}
              />
            </div>
          </div>

          <button
            type="button"
            className="micro-launch-row"
            onClick={onOpenNutrients}
          >
            <div className="gauge-top">
              <span className="gauge-name">
                <Sparkles size={14} className="micro-spark" /> Micros
              </span>
              <span className="gauge-nums">
                <strong>
                  {microsHit80}/{microsTotal}
                </strong>
                <small> ≥80% DV</small>
                <ArrowRight size={14} className="inline-arrow" />
              </span>
            </div>
            <div className="gauge-bar">
              <div
                className="gauge-eaten bar-m-solid"
                style={{ width: `${(microsHit80 / microsTotal) * 100}%` }}
              />
            </div>
          </button>
        </div>

        <div className="split-footer">
          <div className="split-bar">
            <span className="seg-p" style={{ width: `${pPct}%` }} />
            <span className="seg-c" style={{ width: `${cPct}%` }} />
            <span className="seg-f" style={{ width: `${fPct}%` }} />
          </div>
          <div className="split-labels">
            <span>
              <i className="dot-p" /> {pPct}% P
            </span>
            <span>
              <i className="dot-c" /> {cPct}% C
            </span>
            <span>
              <i className="dot-f" /> {fPct}% F
            </span>
            <span className="split-omega">
              Omega-3 {planned.omega3.toFixed(1)}g
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export function SandwichStackDiagram() {
  return (
    <div className="sandwich-diagram" aria-label="Work sandwich assembly order">
      <div className="diagram-head">
        <strong>Night-Before Layer Order</strong>
        <span className="safe-pill">
          <ShieldCheck size={13} /> Safe ~3h room temp (14:45–18:00)
        </span>
      </div>
      <div className="layer-stack">
        {SANDWICH_LAYERS.map((layer, index) => (
          <div key={index} className={`stack-layer tone-${layer.tone}`}>
            <span className="layer-num">{5 - index}</span>
            <strong>{layer.label}</strong>
            <small>{layer.detail}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

export function InlineTimer({
  seconds,
  label = "",
}: {
  seconds: number;
  label?: string;
}) {
  const [remaining, setRemaining] = useState(seconds);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    setRemaining(seconds);
    setRunning(false);
  }, [seconds]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const formatted = `${mins}:${String(secs).padStart(2, "0")}`;
  const pct = seconds > 0 ? ((seconds - remaining) / seconds) * 100 : 0;

  return (
    <div className={`inline-timer ${running ? "running" : ""} ${remaining === 0 ? "finished" : ""}`}>
      <button
        type="button"
        className="timer-main-btn"
        onClick={() => {
          if (remaining === 0) {
            setRemaining(seconds);
            setRunning(true);
          } else {
            setRunning((r) => !r);
          }
        }}
        aria-label={`${running ? "Pause" : "Start"} ${label || formatted} timer`}
      >
        {running ? (
          <Pause size={14} />
        ) : remaining === 0 ? (
          <Check size={14} />
        ) : (
          <Timer size={14} />
        )}
        {label && <span className="timer-label">{label}</span>}
        <strong className="timer-digits">{remaining === 0 ? "Done" : formatted}</strong>
        {!running && remaining === seconds && <Play size={12} />}
      </button>
      {remaining !== seconds && (
        <button
          type="button"
          className="timer-reset-btn"
          onClick={() => {
            setRunning(false);
            setRemaining(seconds);
          }}
          aria-label={`Reset ${label} timer`}
        >
          <RotateCcw size={13} />
        </button>
      )}
      {pct > 0 && (
        <span className="timer-progress" style={{ width: `${pct}%` }} />
      )}
    </div>
  );
}
