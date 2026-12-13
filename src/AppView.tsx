import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ChefHat,
  Clock3,
  ExternalLink,
  Settings2,
  ShoppingBasket,
} from "lucide-react";
import {
  buildRestockShopping,
  shoppingItemKey,
  type ShoppingRow,
} from "./domain";
import {
  RESTOCK_PRESETS,
  type DinnerMode,
  type FoodScheduleData,
  type MainMealVariant,
  type PackInfo,
  type ScheduleIngredient,
} from "./scheduleData";
import { loadData, saveData } from "./storage";
import {
  ExtraModal,
  IconButton,
  IngredientModal,
  PackPriceModal,
  SettingsModal,
} from "./components/Modals";
import { SchedulePage } from "./components/SchedulePage";
import { NutrientsPage } from "./components/NutrientsPage";
import { MainMealPage } from "./components/MainMealPage";
import { ShoppingPage } from "./components/ShoppingPage";

type Page = "today" | "nutrients" | "main-meal" | "shopping";

type Modal =
  | { type: "ingredient"; mealId: string; item?: ScheduleIngredient }
  | { type: "pack"; row: ShoppingRow }
  | { type: "extra" }
  | { type: "settings" };

const navigation = [
  { id: "today", name: "Today", icon: Clock3 },
  { id: "nutrients", name: "Nutrients", icon: Activity },
  { id: "main-meal", name: "Main Meal", icon: ChefHat },
  { id: "shopping", name: "Coop List", icon: ShoppingBasket },
] as const;

export default function AppView() {
  const [data, setData] = useState<FoodScheduleData | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [page, setPage] = useState<Page>("today");
  const [mainMealTab, setMainMealTab] = useState<MainMealVariant>("bolognese");
  const [modal, setModal] = useState<Modal | null>(null);

  const mainRef = useRef<HTMLElement>(null);
  const modalOpener = useRef<HTMLElement | null>(null);

  function closeModal() {
    const opener = modalOpener.current;
    setModal(null);
    setTimeout(() => {
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    }, 0);
  }

  useEffect(() => {
    let active = true;
    loadData()
      .then((value) => {
        if (active) {
          setData(value);
          if (
            value.daySettings.dinnerMode === "bolognese" ||
            value.daySettings.dinnerMode === "lasagna"
          ) {
            setMainMealTab(value.daySettings.dinnerMode);
          }
        }
      })
      .catch(() => {
        if (active) setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!data) return;
    void saveData(data)
      .then(() => setSaveError(false))
      .catch(() => setSaveError(true));
  }, [data]);

  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
  }, [page]);

  const shoppingRows = useMemo(
    () => (data ? buildRestockShopping(data) : []),
    [data],
  );
  const neededCount = shoppingRows.filter((r) => r.state === "needed").length;

  function change(fn: (d: FoodScheduleData) => FoodScheduleData) {
    setData((curr) => (curr ? fn(curr) : curr));
  }

  function setDinnerMode(dinnerMode: DinnerMode) {
    if (dinnerMode === "bolognese" || dinnerMode === "lasagna") {
      setMainMealTab(dinnerMode);
    }
    change((d) => ({
      ...d,
      daySettings: { ...d.daySettings, dinnerMode },
    }));
  }

  function selectMainMealVariant(variant: MainMealVariant) {
    setMainMealTab(variant);
    change((d) =>
      d.daySettings.dinnerMode === "kvarg"
        ? d
        : {
            ...d,
            daySettings: { ...d.daySettings, dinnerMode: variant },
          },
    );
  }

  function toggleList(list: string[], id: string): string[] {
    return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  }

  function handleSaveIngredient(
    mealId: string,
    item: ScheduleIngredient,
    pack?: PackInfo,
  ) {
    change((d) => {
      const nextPack = { ...d.packInfo };
      if (pack) {
        nextPack[shoppingItemKey(item.name, item.unit)] = pack;
      }
      return {
        ...d,
        packInfo: nextPack,
        meals: d.meals.map((meal) => {
          if (meal.id !== mealId) return meal;
          const exists = meal.ingredients.some((i) => i.id === item.id);
          return {
            ...meal,
            ingredients: exists
              ? meal.ingredients.map((i) => (i.id === item.id ? item : i))
              : [...meal.ingredients, item],
          };
        }),
      };
    });
    closeModal();
  }

  function handleDeleteIngredient(mealId: string, itemId: string) {
    change((d) => ({
      ...d,
      meals: d.meals.map((meal) =>
        meal.id === mealId
          ? {
              ...meal,
              ingredients: meal.ingredients.filter((i) => i.id !== itemId),
            }
          : meal,
      ),
    }));
    closeModal();
  }

  function toggleShoppingCheck(row: ShoppingRow, state: "bought" | "pantry") {
    change((d) => ({
      ...d,
      checks: [
        ...d.checks.filter((c) => c.key !== row.key),
        ...(row.state === state
          ? []
          : [{ key: row.key, signature: row.signature, state }]),
      ],
    }));
  }

  if (loadError) {
    return (
      <div className="startup">
        <Clock3 size={42} />
        <h1>Couldn’t open Food Schedule</h1>
        <p>
          Your saved schedule was not overwritten. Close and reopen the app, or
          reload below.
        </p>
        <button className="primary" onClick={() => location.reload()}>
          Reload
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="startup" role="status">
        <img
          src={`${import.meta.env.BASE_URL}favicon.svg`}
          alt=""
          width="60"
          height="60"
        />
        <p>Loading Food Schedule…</p>
      </div>
    );
  }

  const editingMeal =
    modal?.type === "ingredient"
      ? data.meals.find((m) => m.id === modal.mealId)
      : undefined;

  return (
    <>
      <div
        className="app-shell"
        inert={modal !== null}
        onClickCapture={(event) => {
          const target = (event.target as Element).closest<HTMLElement>(
            "button,a[href]",
          );
          if (target) modalOpener.current = target;
        }}
      >
        <aside className="sidebar">
          <a
            className="brand"
            href="#"
            onClick={(e) => {
              e.preventDefault();
              setPage("today");
            }}
            aria-label="Food Schedule home"
          >
            <img
              src={`${import.meta.env.BASE_URL}favicon.svg`}
              width="40"
              height="40"
              alt=""
            />
            <span>
              Food
              <br />
              Schedule
            </span>
          </a>

          <nav aria-label="Main navigation">
            {navigation.map(({ id, name, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={`nav-item ${page === id ? "active" : ""}`}
                aria-current={page === id ? "page" : undefined}
                aria-label={name}
                onClick={() => setPage(id)}
              >
                <Icon size={21} strokeWidth={1.85} />
                <span>{name}</span>
                {id === "shopping" && neededCount > 0 && (
                  <span className="nav-count" aria-hidden="true">
                    {neededCount}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="sidebar-bottom">
            <a
              className="store-link"
              href="https://www.coop.se/butiker-erbjudanden/stora-coop/stora-coop-backebol/"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="store-mark">coop</span>
              <span>
                Stora Coop
                <br />
                <strong>Bäckebol</strong>
              </span>
              <ExternalLink size={14} />
            </a>
            <button
              type="button"
              className="settings-link"
              onClick={() => setModal({ type: "settings" })}
            >
              <Settings2 size={19} /> Settings & backup
            </button>
          </div>
        </aside>

        <div className="content-shell">
          <header className="mobile-header">
            <a
              className="mobile-brand"
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setPage("today");
              }}
            >
              <img
                src={`${import.meta.env.BASE_URL}favicon.svg`}
                alt=""
                width="28"
                height="28"
              />
              <span>Food Schedule</span>
            </a>
            <div className="mobile-header-actions">
              <a
                className="mobile-store-pill"
                href="https://www.coop.se/butiker-erbjudanden/stora-coop/stora-coop-backebol/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open Stora Coop Bäckebol"
              >
                <span className="store-mark">coop</span>
                <ExternalLink size={12} />
              </a>
              <IconButton
                label="Settings & backup"
                onClick={() => setModal({ type: "settings" })}
              >
                <Settings2 size={20} />
              </IconButton>
            </div>
          </header>

          {saveError && (
            <div role="alert" className="save-warning">
              Latest changes couldn’t be saved on this device.
              <button
                type="button"
                onClick={() => setModal({ type: "settings" })}
              >
                Export backup
              </button>
            </div>
          )}

          <main ref={mainRef} id="main-content" className="main-content">
            {page === "today" && (
              <SchedulePage
                data={data}
                onSetDinnerMode={setDinnerMode}
                onToggleWorkDay={() =>
                  change((d) => ({
                    ...d,
                    daySettings: {
                      ...d.daySettings,
                      isWorkDay: !d.daySettings.isWorkDay,
                    },
                  }))
                }
                onSetBeefFat={(beefFat) =>
                  change((d) => ({
                    ...d,
                    daySettings: { ...d.daySettings, beefFat },
                  }))
                }
                onToggleSplitPreGym={() =>
                  change((d) => ({
                    ...d,
                    daySettings: {
                      ...d.daySettings,
                      splitPreGym: !d.daySettings.splitPreGym,
                    },
                  }))
                }
                onToggleBakingSoda={() =>
                  change((d) => ({
                    ...d,
                    daySettings: {
                      ...d.daySettings,
                      includeBakingSoda: !d.daySettings.includeBakingSoda,
                    },
                  }))
                }
                onToggleEaten={(mealId) =>
                  change((d) => ({
                    ...d,
                    eatenMealIds: toggleList(d.eatenMealIds, mealId),
                  }))
                }
                onToggleSkipMeal={(mealId) =>
                  change((d) => ({
                    ...d,
                    skippedMealIds: toggleList(d.skippedMealIds, mealId),
                    eatenMealIds: d.eatenMealIds.filter((id) => id !== mealId),
                  }))
                }
                onToggleSupplement={(suppId) =>
                  change((d) => ({
                    ...d,
                    takenSupplementIds: toggleList(
                      d.takenSupplementIds,
                      suppId,
                    ),
                  }))
                }
                onResetDay={() =>
                  change((d) => ({
                    ...d,
                    eatenMealIds: [],
                    takenSupplementIds: [],
                  }))
                }
                onEditIngredient={(mealId, item) =>
                  setModal({ type: "ingredient", mealId, item })
                }
                onAddIngredient={(mealId) =>
                  setModal({ type: "ingredient", mealId })
                }
                onOpenNutrients={() => setPage("nutrients")}
                onOpenMainMeal={(variant) => {
                  setMainMealTab(variant);
                  setPage("main-meal");
                }}
              />
            )}

            {page === "nutrients" && (
              <NutrientsPage data={data} onSetDinnerMode={setDinnerMode} />
            )}

            {page === "main-meal" && (
              <MainMealPage
                data={data}
                activeVariant={mainMealTab}
                onSelectVariant={selectMainMealVariant}
                onSetDinnerMode={setDinnerMode}
                onSetPortions={(variant, portions) =>
                  change((d) =>
                    variant === "lasagna"
                      ? { ...d, lasagnaBatchPortions: portions }
                      : { ...d, bologneseBatchPortions: portions },
                  )
                }
                onSetBeefFat={(beefFat) =>
                  change((d) => ({
                    ...d,
                    daySettings: { ...d.daySettings, beefFat },
                  }))
                }
                onToggleBakingSoda={() =>
                  change((d) => ({
                    ...d,
                    daySettings: {
                      ...d.daySettings,
                      includeBakingSoda: !d.daySettings.includeBakingSoda,
                    },
                  }))
                }
                onToggleStep={(variant, step) =>
                  change((d) => {
                    if (variant === "lasagna") {
                      return {
                        ...d,
                        lasagnaCookedSteps: d.lasagnaCookedSteps.includes(step)
                          ? d.lasagnaCookedSteps.filter((x) => x !== step)
                          : [...d.lasagnaCookedSteps, step],
                      };
                    }
                    return {
                      ...d,
                      cookedSteps: d.cookedSteps.includes(step)
                        ? d.cookedSteps.filter((x) => x !== step)
                        : [...d.cookedSteps, step],
                    };
                  })
                }
                onResetCook={(variant) =>
                  change((d) =>
                    variant === "lasagna"
                      ? { ...d, lasagnaCookedSteps: [] }
                      : { ...d, cookedSteps: [] },
                  )
                }
                onShopBatch={(variant) => {
                  change((d) => ({
                    ...d,
                    restockPreset:
                      variant === "lasagna" ? "lasagna-tray" : "bolognese-pot",
                    restockCounts: {
                      bolognesePortions:
                        variant === "bolognese" ? d.bologneseBatchPortions : 0,
                      lasagnaPortions:
                        variant === "lasagna" ? d.lasagnaBatchPortions : 0,
                      kvargBowls: 0,
                      workSandwiches: 0,
                      eggKesoMeals: 0,
                      preGymShakes: 0,
                    },
                  }));
                  setPage("shopping");
                }}
                onOpenNutrients={() => setPage("nutrients")}
              />
            )}

            {page === "shopping" && (
              <ShoppingPage
                data={data}
                onSelectPreset={(preset) =>
                  change((d) => ({
                    ...d,
                    restockPreset: preset,
                    restockCounts:
                      RESTOCK_PRESETS[preset].counts ?? d.restockCounts,
                  }))
                }
                onUpdateCounts={(restockCounts) =>
                  change((d) => ({
                    ...d,
                    restockPreset: "custom",
                    restockCounts,
                  }))
                }
                onCheck={toggleShoppingCheck}
                onResetTicks={() => change((d) => ({ ...d, checks: [] }))}
                onEditPrice={(row) => setModal({ type: "pack", row })}
                onAddExtra={() => setModal({ type: "extra" })}
                onRemoveExtra={(ids) =>
                  change((d) => ({
                    ...d,
                    extras: d.extras.filter((e) => !ids.includes(e.id)),
                  }))
                }
              />
            )}
          </main>
        </div>
      </div>

      {modal?.type === "ingredient" && editingMeal && (
        <IngredientModal
          mealName={editingMeal.name}
          initial={modal.item}
          packInfo={
            modal.item
              ? data.packInfo[
                  shoppingItemKey(modal.item.name, modal.item.unit)
                ]
              : undefined
          }
          onClose={closeModal}
          onSave={(item, pack) =>
            handleSaveIngredient(modal.mealId, item, pack)
          }
          onDelete={
            modal.item
              ? () => handleDeleteIngredient(modal.mealId, modal.item!.id)
              : undefined
          }
        />
      )}

      {modal?.type === "pack" && (
        <PackPriceModal
          name={modal.row.name}
          unit={modal.row.unit}
          searchTerm={modal.row.searchTerm}
          initial={data.packInfo[modal.row.itemKey]}
          onClose={closeModal}
          onSave={(itemKey, pack) => {
            change((d) => ({
              ...d,
              packInfo: { ...d.packInfo, [itemKey]: pack },
            }));
            closeModal();
          }}
        />
      )}

      {modal?.type === "extra" && (
        <ExtraModal
          onClose={closeModal}
          onSave={(name, amount, unit, category) => {
            change((d) => ({
              ...d,
              extras: [
                ...d.extras,
                { id: crypto.randomUUID(), name, amount, unit, category },
              ],
            }));
            closeModal();
          }}
        />
      )}

      {modal?.type === "settings" && (
        <SettingsModal
          data={data}
          onClose={closeModal}
          onUpdateTargets={(targets) => change((d) => ({ ...d, targets }))}
          onRestore={async (next) => {
            await saveData(next);
            setData(next);
            setPage("today");
            setSaveError(false);
          }}
        />
      )}
    </>
  );
}
