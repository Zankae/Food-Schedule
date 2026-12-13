import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Check,
  Download,
  ExternalLink,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  AISLE_ORDER,
  coopSearch,
  dateISO,
  decimal,
  shoppingItemKey,
} from "../domain";
import {
  FOOD_CATALOGUE,
  type NutritionTotals,
  type Unit,
} from "../nutrition";
import {
  createDefaultScheduleData,
  type Availability,
  type FoodScheduleData,
  type PackInfo,
  type ScheduleIngredient,
  type UserTargets,
} from "../scheduleData";
import { makeBackup, parseBackup } from "../storage";

export const UNITS: Unit[] = ["g", "kg", "ml", "l", "pcs"];

export function IconButton({
  label,
  onClick,
  children,
  className = "",
  disabled = false,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={`icon-button ${className}`}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function Stepper({
  value,
  onChange,
  label,
  min = 0,
  max = 50,
}: {
  value: number;
  onChange: (value: number) => void;
  label: string;
  min?: number;
  max?: number;
}) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <IconButton
        label={`Decrease ${label}`}
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
      >
        <Minus size={16} />
      </IconButton>
      <output aria-label={label}>{value}</output>
      <IconButton
        label={`Increase ${label}`}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
      >
        <Plus size={16} />
      </IconButton>
    </div>
  );
}

export function StatusBadge({ value }: { value: Availability }) {
  return (
    <span className={`stock-status ${value}`}>
      {value === "found" ? (
        <>
          <Check size={13} /> Found at Coop
        </>
      ) : value === "substitute" ? (
        "Needs substitute"
      ) : (
        "Unchecked"
      )}
    </span>
  );
}

export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const heading = useId();
  const ref = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const closeCb = useRef(onClose);
  closeCb.current = onClose;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeCb.current();
      }
      if (event.key !== "Tab") return;
      const items = Array.from(
        ref.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), a[href], input:not(:disabled), select, textarea, summary, [tabindex="0"]',
        ) ?? [],
      ).filter(
        (el) =>
          !el.closest("details:not([open])") || el.tagName === "SUMMARY",
      );
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={heading}
        className="modal"
      >
        <header className="modal-header">
          <h2 id={heading}>{title}</h2>
          <button
            type="button"
            ref={closeRef}
            className="icon-button"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={21} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}

export function IngredientModal({
  mealName,
  initial,
  packInfo,
  onSave,
  onDelete,
  onClose,
}: {
  mealName: string;
  initial?: ScheduleIngredient;
  packInfo?: PackInfo;
  onSave: (item: ScheduleIngredient, pack?: PackInfo) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [foodId, setFoodId] = useState<string | null>(initial?.foodId ?? null);
  const [searchTerm, setSearchTerm] = useState(initial?.searchTerm ?? "");
  const [amount, setAmount] = useState(initial ? String(initial.amount) : "");
  const [unit, setUnit] = useState<Unit>(initial?.unit ?? "g");
  const [category, setCategory] = useState(initial?.category ?? "Pantry");
  const [gramsPerUnit, setGramsPerUnit] = useState(
    initial?.gramsPerUnit ? String(initial.gramsPerUnit) : "",
  );
  const [customKcal, setCustomKcal] = useState(
    initial?.customPer100?.kcal != null ? String(initial.customPer100.kcal) : "",
  );
  const [customP, setCustomP] = useState(
    initial?.customPer100?.protein != null
      ? String(initial.customPer100.protein)
      : "",
  );
  const [customC, setCustomC] = useState(
    initial?.customPer100?.carbs != null
      ? String(initial.customPer100.carbs)
      : "",
  );
  const [customF, setCustomF] = useState(
    initial?.customPer100?.fat != null ? String(initial.customPer100.fat) : "",
  );
  const [packSize, setPackSize] = useState(
    packInfo?.packSize != null ? String(packInfo.packSize) : "",
  );
  const [packPrice, setPackPrice] = useState(
    packInfo?.packPrice != null ? String(packInfo.packPrice) : "",
  );
  const [availability, setAvailability] = useState<Availability>(
    packInfo?.availability ?? "unchecked",
  );
  const [chosen, setChosen] = useState(Boolean(initial));
  const [error, setError] = useState("");

  const suggestions = FOOD_CATALOGUE.filter((item) =>
    `${item.name} ${item.searchTerm}`
      .toLowerCase()
      .includes(name.trim().toLowerCase()),
  ).slice(0, 6);

  function submit(event: FormEvent) {
    event.preventDefault();
    const n = decimal(amount);
    const size = packSize.trim() ? decimal(packSize) : null;
    const price = packPrice.trim() ? decimal(packPrice) : null;

    if (!name.trim() || n === null || n <= 0) {
      setError("Enter a food name and an amount greater than zero.");
      return;
    }
    if (
      (packSize.trim() && (size === null || size <= 0)) ||
      (packPrice.trim() && price === null)
    ) {
      setError("Check pack size and price (dot or Swedish comma allowed).");
      return;
    }
    if ((size === null) !== (price === null)) {
      setError("Enter both pack size and pack price, or leave both empty.");
      return;
    }

    let customPer100: Partial<NutritionTotals> | null =
      initial?.customPer100 ?? null;
    if (!foodId && (customKcal || customP || customC || customF)) {
      customPer100 = {
        kcal: decimal(customKcal) ?? 0,
        protein: decimal(customP) ?? 0,
        carbs: decimal(customC) ?? 0,
        fat: decimal(customF) ?? 0,
      };
    }

    const gpu = gramsPerUnit.trim() ? decimal(gramsPerUnit) : null;

    const savedItem: ScheduleIngredient = {
      id: initial?.id ?? crypto.randomUUID(),
      foodId,
      name: name.trim(),
      searchTerm: searchTerm.trim() || name.trim(),
      category,
      amount: n,
      unit,
      gramsPerUnit: unit === "pcs" ? (gpu ?? initial?.gramsPerUnit ?? 100) : null,
      note: initial?.note,
      microTags: initial?.microTags,
      serveSide: initial?.serveSide,
      prepGroup: initial?.prepGroup,
      customPer100,
    };

    const nextPack: PackInfo | undefined =
      size !== null || availability !== "unchecked"
        ? {
            packSize: size,
            packPrice: price,
            availability,
            checkedAt:
              availability === "unchecked"
                ? null
                : availability !== packInfo?.availability
                  ? new Date().toISOString()
                  : (packInfo?.checkedAt ?? new Date().toISOString()),
          }
        : undefined;

    onSave(savedItem, nextPack);
  }

  return (
    <Dialog
      title={initial ? `Edit item · ${mealName}` : `Add item · ${mealName}`}
      onClose={onClose}
    >
      <form onSubmit={submit} className="modal-body">
        <label>
          Food name
          <input
            value={name}
            maxLength={150}
            onChange={(e) => {
              setName(e.target.value);
              setSearchTerm(e.target.value);
              setFoodId(null);
              setChosen(false);
            }}
            placeholder="Search Coop foods (e.g. nötfärs, keso, salmon)"
            autoComplete="off"
          />
        </label>

        {!chosen && suggestions.length > 0 && (
          <div className="suggestions">
            {suggestions.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => {
                  setName(item.name);
                  setFoodId(item.id);
                  setSearchTerm(item.searchTerm);
                  setCategory(item.category);
                  setUnit(item.defaultUnit);
                  if (item.gramsPerUnit)
                    setGramsPerUnit(String(item.gramsPerUnit));
                  setChosen(true);
                }}
              >
                <span>
                  <strong>{item.name}</strong>
                  {item.highlight && <small>{item.highlight}</small>}
                </span>
                <Plus size={16} />
              </button>
            ))}
          </div>
        )}

        <div className="form-row">
          <label>
            Amount
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              type="text"
              inputMode="decimal"
              placeholder="e.g. 100"
              maxLength={16}
            />
          </label>
          <label>
            Unit
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as Unit)}
            >
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="form-row">
          <label>
            Coop Aisle
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {AISLE_ORDER.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          {unit === "pcs" && (
            <label>
              Grams per piece
              <input
                value={gramsPerUnit}
                onChange={(e) => setGramsPerUnit(e.target.value)}
                type="text"
                inputMode="decimal"
                placeholder="e.g. 60"
              />
            </label>
          )}
        </div>

        {!foodId && (
          <details className="price-details" open={!initial}>
            <summary>Custom macros per 100g/ml (optional)</summary>
            <div className="form-grid-4">
              <label>
                kcal
                <input
                  value={customKcal}
                  onChange={(e) => setCustomKcal(e.target.value)}
                  inputMode="decimal"
                  placeholder="0"
                />
              </label>
              <label>
                Protein (g)
                <input
                  value={customP}
                  onChange={(e) => setCustomP(e.target.value)}
                  inputMode="decimal"
                  placeholder="0"
                />
              </label>
              <label>
                Carbs (g)
                <input
                  value={customC}
                  onChange={(e) => setCustomC(e.target.value)}
                  inputMode="decimal"
                  placeholder="0"
                />
              </label>
              <label>
                Fat (g)
                <input
                  value={customF}
                  onChange={(e) => setCustomF(e.target.value)}
                  inputMode="decimal"
                  placeholder="0"
                />
              </label>
            </div>
          </details>
        )}

        <details
          className="price-details"
          open={packInfo?.packPrice != null ? true : undefined}
        >
          <summary>Coop pack price & stock</summary>
          <div className="form-row">
            <label>
              Pack size ({unit === "kg" ? "g" : unit === "l" ? "ml" : unit})
              <input
                value={packSize}
                onChange={(e) => setPackSize(e.target.value)}
                inputMode="decimal"
                placeholder="e.g. 500"
              />
            </label>
            <label>
              Price per pack (kr)
              <input
                value={packPrice}
                onChange={(e) => setPackPrice(e.target.value)}
                inputMode="decimal"
                placeholder="e.g. 49,90"
              />
            </label>
          </div>
          <div className="store-field">
            <div className="section-row">
              <strong>Coop Bäckebol</strong>
              <a
                href={coopSearch(searchTerm || name)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link"
              >
                Search Coop <ExternalLink size={14} />
              </a>
            </div>
            <label>
              Availability
              <select
                value={availability}
                onChange={(e) =>
                  setAvailability(e.target.value as Availability)
                }
              >
                <option value="unchecked">Not checked</option>
                <option value="found">Found at Coop</option>
                <option value="substitute">Needs substitute</option>
              </select>
            </label>
          </div>
        </details>

        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}

        <footer className="modal-actions">
          {onDelete && (
            <button type="button" className="danger-link" onClick={onDelete}>
              <Trash2 size={17} /> Remove
            </button>
          )}
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary">
            {initial ? "Save item" : "Add to meal"}
          </button>
        </footer>
      </form>
    </Dialog>
  );
}

export function PackPriceModal({
  name,
  unit,
  searchTerm,
  initial,
  onSave,
  onClose,
}: {
  name: string;
  unit: Unit;
  searchTerm: string;
  initial?: PackInfo;
  onSave: (itemKey: string, pack: PackInfo) => void;
  onClose: () => void;
}) {
  const [packSize, setPackSize] = useState(
    initial?.packSize != null ? String(initial.packSize) : "",
  );
  const [packPrice, setPackPrice] = useState(
    initial?.packPrice != null ? String(initial.packPrice) : "",
  );
  const [availability, setAvailability] = useState<Availability>(
    initial?.availability ?? "unchecked",
  );
  const [error, setError] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    const size = packSize.trim() ? decimal(packSize) : null;
    const price = packPrice.trim() ? decimal(packPrice) : null;
    if (
      (packSize.trim() && (size === null || size <= 0)) ||
      (packPrice.trim() && price === null)
    ) {
      setError("Use valid numbers (dot or Swedish comma).");
      return;
    }
    if ((size === null) !== (price === null)) {
      setError("Enter both pack size and pack price, or leave both blank.");
      return;
    }
    onSave(shoppingItemKey(name, unit), {
      packSize: size,
      packPrice: price,
      availability,
      checkedAt:
        availability === "unchecked" ? null : new Date().toISOString(),
    });
  }

  return (
    <Dialog title={`Coop price · ${name}`} onClose={onClose}>
      <form onSubmit={submit} className="modal-body">
        <div className="form-row">
          <label>
            Pack size ({unit})
            <input
              value={packSize}
              onChange={(e) => setPackSize(e.target.value)}
              inputMode="decimal"
              placeholder={unit === "g" ? "e.g. 500" : "e.g. 1"}
            />
          </label>
          <label>
            Price per pack (kr)
            <input
              value={packPrice}
              onChange={(e) => setPackPrice(e.target.value)}
              inputMode="decimal"
              placeholder="e.g. 34,90"
            />
          </label>
        </div>
        <div className="store-field">
          <div className="section-row">
            <strong>Stora Coop Bäckebol</strong>
            <a
              href={coopSearch(searchTerm)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link"
            >
              Open search <ExternalLink size={14} />
            </a>
          </div>
          <label>
            Availability
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value as Availability)}
            >
              <option value="unchecked">Not checked</option>
              <option value="found">Found at Coop</option>
              <option value="substitute">Needs substitute</option>
            </select>
          </label>
        </div>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <footer className="modal-actions">
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary">
            Save price
          </button>
        </footer>
      </form>
    </Dialog>
  );
}

export function ExtraModal({
  onSave,
  onClose,
}: {
  onSave: (name: string, amount: number, unit: Unit, category: string) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("1");
  const [unit, setUnit] = useState<Unit>("pcs");
  const [category, setCategory] = useState<string>("Supplements & Other");
  const [error, setError] = useState("");

  return (
    <Dialog title="Add extra Coop item" onClose={onClose}>
      <form
        className="modal-body"
        onSubmit={(e) => {
          e.preventDefault();
          const n = decimal(amount);
          if (!name.trim() || n === null || n <= 0) {
            setError("Enter an item name and an amount greater than zero.");
            return;
          }
          onSave(name.trim(), n, unit, category);
        }}
      >
        <label>
          Item name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={150}
            placeholder="e.g. Black coffee beans, dish soap"
          />
        </label>
        <div className="form-row">
          <label>
            Amount
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              inputMode="decimal"
            />
          </label>
          <label>
            Unit
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as Unit)}
            >
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Aisle
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {AISLE_ORDER.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <footer className="modal-actions">
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary">
            Add item
          </button>
        </footer>
      </form>
    </Dialog>
  );
}

export function downloadText(
  text: string,
  filename: string,
  type = "application/json",
) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export function SettingsModal({
  data,
  onUpdateTargets,
  onRestore,
  onClose,
}: {
  data: FoodScheduleData;
  onUpdateTargets: (targets: UserTargets) => void;
  onRestore: (next: FoodScheduleData) => Promise<void>;
  onClose: () => void;
}) {
  const [targets, setTargets] = useState<UserTargets>(data.targets);
  const [pending, setPending] = useState<FoodScheduleData | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  function saveTargets(e: FormEvent) {
    e.preventDefault();
    if (targets.kcalMin >= targets.kcalMax) {
      setError("Min kcal must be less than Max kcal.");
      return;
    }
    setError("");
    onUpdateTargets(targets);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  }

  return (
    <Dialog title="Settings & backup" onClose={onClose}>
      <div className="modal-body settings-body">
        <form onSubmit={saveTargets} className="settings-section">
          <h3>Recomp Profile & Targets</h3>
          <div className="form-grid-4">
            <label>
              Weight (kg)
              <input
                type="number"
                value={targets.weightKg}
                min={40}
                max={200}
                onChange={(e) =>
                  setTargets({ ...targets, weightKg: Number(e.target.value) || 82 })
                }
              />
            </label>
            <label>
              Min kcal
              <input
                type="number"
                value={targets.kcalMin}
                min={1000}
                max={6000}
                step={50}
                onChange={(e) =>
                  setTargets({ ...targets, kcalMin: Number(e.target.value) || 2200 })
                }
              />
            </label>
            <label>
              Max kcal
              <input
                type="number"
                value={targets.kcalMax}
                min={1000}
                max={6000}
                step={50}
                onChange={(e) =>
                  setTargets({ ...targets, kcalMax: Number(e.target.value) || 2500 })
                }
              />
            </label>
            <label>
              Protein goal (g)
              <input
                type="number"
                value={targets.proteinTarget}
                min={60}
                max={350}
                onChange={(e) =>
                  setTargets({
                    ...targets,
                    proteinTarget: Number(e.target.value) || 180,
                  })
                }
              />
            </label>
          </div>
          <button type="submit" className="secondary full-width">
            {savedNotice ? (
              <>
                <Check size={16} /> Targets saved
              </>
            ) : (
              "Save targets"
            )}
          </button>
        </form>

        <section className="settings-section">
          <h3>Offline Backup</h3>
          <div className="button-row">
            <button
              type="button"
              className="secondary full-width"
              onClick={() =>
                downloadText(
                  makeBackup(data),
                  `Food-Schedule-${dateISO()}.json`,
                )
              }
            >
              <Download size={18} /> Export JSON
            </button>
            <label className="file-button secondary full-width">
              <Upload size={18} /> Import JSON
              <input
                type="file"
                accept=".json,application/json"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  setError("");
                  setPending(null);
                  try {
                    setPending(parseBackup(await file.text()));
                  } catch (err) {
                    setError((err as Error).message);
                  }
                }}
              />
            </label>
          </div>

          {pending && (
            <div className="import-confirm">
              <p>
                Valid <strong>Food Schedule</strong> backup ready. Replace your
                saved local schedule?
              </p>
              <div className="button-row">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setPending(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="primary"
                  onClick={async () => {
                    await onRestore(pending);
                    onClose();
                  }}
                >
                  Replace & import
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="settings-section">
          <h3>Restore Default Night-Shift Plan</h3>
          {!confirmReset ? (
            <button
              type="button"
              className="secondary full-width"
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw size={17} /> Reset to original schedule
            </button>
          ) : (
            <div className="import-confirm">
              <p>
                Reset all meals, amounts, and ticks back to your original
                Night-Shift Recomp Plan?
              </p>
              <div className="button-row">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setConfirmReset(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="danger"
                  onClick={async () => {
                    await onRestore(createDefaultScheduleData());
                    onClose();
                  }}
                >
                  Reset everything
                </button>
              </div>
            </div>
          )}
        </section>

        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}

        <p className="version">
          Food Schedule · Night-Shift Recomp · Offline PWA
        </p>
      </div>
    </Dialog>
  );
}
