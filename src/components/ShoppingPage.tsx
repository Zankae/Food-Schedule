import { useState } from "react";
import {
  Check,
  Clipboard,
  ExternalLink,
  PackageCheck,
  Pencil,
  Plus,
  RotateCcw,
  ShoppingBasket,
  X,
} from "lucide-react";
import {
  AISLE_ORDER,
  buildRestockShopping,
  coopSearch,
  displayAmount,
  effectiveRestockCounts,
  money,
  type ShoppingRow,
} from "../domain";
import {
  RESTOCK_PRESETS,
  type FoodScheduleData,
  type RestockCounts,
  type RestockPreset,
} from "../scheduleData";
import { IconButton, StatusBadge, Stepper } from "./Modals";

export function ShoppingPage({
  data,
  onSelectPreset,
  onUpdateCounts,
  onCheck,
  onResetTicks,
  onEditPrice,
  onAddExtra,
  onRemoveExtra,
}: {
  data: FoodScheduleData;
  onSelectPreset: (preset: Exclude<RestockPreset, "custom">) => void;
  onUpdateCounts: (counts: RestockCounts) => void;
  onCheck: (row: ShoppingRow, state: "bought" | "pantry") => void;
  onResetTicks: () => void;
  onEditPrice: (row: ShoppingRow) => void;
  onAddExtra: () => void;
  onRemoveExtra: (ids: string[]) => void;
}) {
  const [showDone, setShowDone] = useState(true);
  const [copied, setCopied] = useState(false);
  const [fallback, setFallback] = useState("");

  const rows = buildRestockShopping(data);
  const counts = effectiveRestockCounts(data);

  const needed = rows.filter((r) => r.state === "needed");
  const priced = needed.filter((r) => r.buyCost !== null);
  const cost = priced.reduce((sum, r) => sum + (r.buyCost ?? 0), 0);

  const copyText = [
    "Food Schedule · Stora Coop Bäckebol",
    ...needed.map(
      (r) =>
        `• ${r.name} — ${displayAmount(r.amount, r.unit)}${r.packs !== null ? ` (${r.packs} ${r.packs === 1 ? "pack" : "packs"})` : ""}`,
    ),
    "",
    priced.length
      ? `${priced.length < needed.length ? "Known-price subtotal" : "Estimated pack cost"}: ${money(cost)}`
      : "No pack prices entered yet",
  ].join("\n");

  async function copyList() {
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setFallback(copyText);
    }
  }

  return (
    <div className="page shopping-page">
      <header className="page-heading">
        <div>
          <h1>Coop Restock List</h1>
          <p className="page-meta">
            Stora Coop Bäckebol · No calendar, just pick your batch counts
          </p>
        </div>
        <div className="button-row">
          <button
            type="button"
            className="secondary"
            disabled={!rows.length}
            onClick={() => void copyList()}
          >
            <Clipboard size={17} /> {copied ? "Copied" : "Copy list"}
          </button>
          <button type="button" className="primary" onClick={onAddExtra}>
            <Plus size={19} /> Add extra
          </button>
        </div>
      </header>

      <section className="restock-builder" aria-label="Restock quantities">
        <div className="preset-row">
          {(
            Object.entries(RESTOCK_PRESETS) as [
              Exclude<RestockPreset, "custom">,
              (typeof RESTOCK_PRESETS)["week-521"],
            ][]
          ).map(([key, preset]) => (
            <button
              key={key}
              type="button"
              className={`preset-card ${data.restockPreset === key ? "active" : ""}`}
              aria-pressed={data.restockPreset === key}
              onClick={() => onSelectPreset(key)}
            >
              <strong>{preset.label}</strong>
              <small>{preset.sub}</small>
            </button>
          ))}
        </div>

        <div className="batch-counters">
          <div className="counter-chip">
            <span>Bolognese portions</span>
            <Stepper
              value={counts.bolognesePortions}
              label="Bolognese portions"
              onChange={(v) =>
                onUpdateCounts({ ...counts, bolognesePortions: v })
              }
            />
          </div>
          <div className="counter-chip">
            <span>Lasagna slices</span>
            <Stepper
              value={counts.lasagnaPortions}
              label="Lasagna slices"
              onChange={(v) =>
                onUpdateCounts({ ...counts, lasagnaPortions: v })
              }
            />
          </div>
          <div className="counter-chip">
            <span>Kvarg bowls</span>
            <Stepper
              value={counts.kvargBowls}
              label="Kvarg bowls"
              onChange={(v) => onUpdateCounts({ ...counts, kvargBowls: v })}
            />
          </div>
          <div className="counter-chip">
            <span>Work sandwiches</span>
            <Stepper
              value={counts.workSandwiches}
              label="Work sandwiches"
              onChange={(v) => onUpdateCounts({ ...counts, workSandwiches: v })}
            />
          </div>
          <div className="counter-chip">
            <span>Egg & Keso meals</span>
            <Stepper
              value={counts.eggKesoMeals}
              label="Egg and Keso meals"
              onChange={(v) => onUpdateCounts({ ...counts, eggKesoMeals: v })}
            />
          </div>
          <div className="counter-chip">
            <span>Pre-gym shakes</span>
            <Stepper
              value={counts.preGymShakes}
              label="Pre-gym shakes"
              onChange={(v) => onUpdateCounts({ ...counts, preGymShakes: v })}
            />
          </div>
        </div>
      </section>

      {fallback && (
        <label className="copy-fallback">
          Copy shopping list
          <textarea
            readOnly
            value={fallback}
            rows={6}
            onFocus={(e) => e.target.select()}
          />
          <button
            type="button"
            className="text-button"
            onClick={() => setFallback("")}
          >
            Close
          </button>
        </label>
      )}

      <div className="shopping-overview">
        <div>
          <span>Still to buy</span>
          <strong>
            {needed.length}
            <small> / {rows.length} items</small>
          </strong>
        </div>
        <div>
          <span>
            {priced.length < needed.length
              ? "Known-price subtotal"
              : "Estimated pack cost"}
          </span>
          <strong>
            {priced.length
              ? money(cost)
              : !needed.length && rows.length
                ? money(0)
                : "—"}
          </strong>
          {needed.length - priced.length > 0 && (
            <small>{needed.length - priced.length} without pack price</small>
          )}
        </div>
      </div>

      {rows.length > 0 && (
        <div className="shopping-tools">
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={showDone}
              onChange={(e) => setShowDone(e.target.checked)}
            />
            Show bought & in cupboard
          </label>
          <button
            type="button"
            className="text-button"
            disabled={!rows.some((r) => r.state !== "needed")}
            onClick={onResetTicks}
          >
            <RotateCcw size={15} /> Reset ticks
          </button>
        </div>
      )}

      {!rows.length ? (
        <section className="empty-state">
          <ShoppingBasket size={40} strokeWidth={1.4} />
          <h2>No restock items selected</h2>
          <p>Tap a preset above or raise any meal count to build your Coop list.</p>
        </section>
      ) : (
        <div className="shopping-groups">
          {AISLE_ORDER.map((category) => {
            const group = rows.filter(
              (r) =>
                r.category === category && (showDone || r.state === "needed"),
            );
            if (!group.length) return null;
            return (
              <section className="shopping-group" key={category}>
                <h2>
                  {category}
                  <span>{group.length}</span>
                </h2>
                <div className="shopping-items">
                  {group.map((row) => (
                    <div
                      key={row.key}
                      className={`shopping-item ${row.state !== "needed" ? "checked" : ""}`}
                    >
                      <label className="bought-check">
                        <input
                          type="checkbox"
                          aria-label={`Bought ${row.name}`}
                          checked={row.state === "bought"}
                          onChange={() => onCheck(row, "bought")}
                        />
                        <span aria-hidden="true">
                          <Check size={19} />
                        </span>
                      </label>

                      <div className="shopping-item-content">
                        <div className="shopping-item-top">
                          <strong>{row.name}</strong>
                          <span className="shopping-amount">
                            {displayAmount(row.amount, row.unit)}
                          </span>
                        </div>
                        <div className="shopping-item-bottom">
                          <span>
                            {row.packs !== null
                              ? `${row.packs} ${row.packs === 1 ? "pack" : "packs"} × ${displayAmount(row.packSize!, row.unit)}`
                              : "Tap pencil to add Coop pack price"}
                            {row.buyCost !== null
                              ? ` · ${money(row.buyCost)}`
                              : ""}
                          </span>
                          <StatusBadge value={row.availability} />
                        </div>
                        {row.sources.length > 0 && (
                          <p className="item-sources">
                            {row.sources.join(" · ")}
                          </p>
                        )}
                        {row.state === "pantry" && (
                          <small className="pantry-note">In cupboard</small>
                        )}
                      </div>

                      <div className="shopping-item-actions">
                        <IconButton
                          label={`Set Coop price for ${row.name}`}
                          onClick={() => onEditPrice(row)}
                        >
                          <Pencil size={17} />
                        </IconButton>
                        <IconButton
                          label={
                            row.state === "pantry"
                              ? `Need ${row.name} after all`
                              : `Already have ${row.name}`
                          }
                          className={
                            row.state === "pantry" ? "pantry-active" : ""
                          }
                          onClick={() => onCheck(row, "pantry")}
                        >
                          <PackageCheck size={18} />
                        </IconButton>
                        <a
                          className="icon-button"
                          aria-label={`Find ${row.name} at Coop`}
                          href={coopSearch(row.searchTerm)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink size={17} />
                        </a>
                        {row.extraIds.length > 0 && (
                          <IconButton
                            label={`Remove extra ${row.name}`}
                            onClick={() => onRemoveExtra(row.extraIds)}
                          >
                            <X size={17} />
                          </IconButton>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
