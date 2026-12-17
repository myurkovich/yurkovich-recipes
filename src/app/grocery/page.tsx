"use client";

import { guessAisle } from "@/lib/aisle-classifier";
import {
  addOrMergeGroceryItems,
  addRecipeToGroceryList,
  clearAllGroceryItems,
  clearCheckedGroceryItems,
  deleteGroceryItem,
  fetchGroceryItems,
  fetchLearnedAisles,
  fetchRecipes,
  rememberItemAisles,
  toggleGroceryItem,
} from "@/lib/data-store";
import { normalizeName } from "@/lib/grocery-utils";
import {
  getGroceryListInfo,
  resetToPrivateGroceryList,
  setSharedGroceryListCode,
} from "@/lib/personal-store";
import { formatAmount, sortAisleOrder } from "@/lib/grocery-utils";
import { AISLES, COMMON_UNITS, GroceryItem, Recipe } from "@/lib/types";
import {
  BookPlus,
  Check,
  CheckCheck,
  Copy,
  Lock,
  Plus,
  ShoppingCart,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

export default function GroceryPage() {
  const [items, setItems] = useState<GroceryItem[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);

  // Manual quick-add state
  const [newName, setNewName] = useState("");
  const [newQty, setNewQty] = useState("");
  const [newUnit, setNewUnit] = useState("");
  const [newAisle, setNewAisle] = useState<string>("Pantry");
  const [aisleManuallySet, setAisleManuallySet] = useState(false);
  const [learnedAisles, setLearnedAisles] = useState<Record<string, string>>({});
  const [adding, setAdding] = useState(false);

  // Household / Private grocery list sharing modal
  const [listInfo, setListInfo] = useState<{ code: string; isCustomShared: boolean }>({
    code: "",
    isCustomShared: false,
  });
  const [shareOpen, setShareOpen] = useState(false);
  const [shareCodeInput, setShareCodeInput] = useState("");
  const [shareError, setShareError] = useState<string | null>(null);

  // Multi-recipe picker modal
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedRecipeIds, setSelectedRecipeIds] = useState<Record<string, boolean>>({});
  const [addingRecipes, setAddingRecipes] = useState(false);

  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const info = getGroceryListInfo();
    setListInfo(info);
    setShareCodeInput(info.isCustomShared ? info.code : "");
    Promise.all([fetchGroceryItems(), fetchRecipes(), fetchLearnedAisles()])
      .then(([g, r, aisles]) => {
        if (mounted) {
          setItems(g);
          setRecipes(r);
          setLearnedAisles(aisles);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  async function reloadGroceryList() {
    setLoading(true);
    try {
      const g = await fetchGroceryItems();
      setItems(g);
    } finally {
      setLoading(false);
    }
  }

  async function handleLinkSharedCode(e: React.FormEvent) {
    e.preventDefault();
    setShareError(null);
    try {
      const code = setSharedGroceryListCode(shareCodeInput);
      setListInfo({ code, isCustomShared: true });
      setShareCodeInput(code);
      setShareOpen(false);
      showToast(`Linked to shared list "${code}"`);
      await reloadGroceryList();
    } catch (err) {
      setShareError(err instanceof Error ? err.message : "Invalid code");
    }
  }

  async function handleSwitchToPrivate() {
    const fresh = resetToPrivateGroceryList();
    setListInfo({ code: fresh, isCustomShared: false });
    setShareCodeInput("");
    setShareOpen(false);
    showToast("Switched to a fresh private list");
    await reloadGroceryList();
  }

  function handleCopyCode() {
    if (!listInfo.code) return;
    navigator.clipboard?.writeText(listInfo.code).catch(() => {});
    showToast(`Copied code "${listInfo.code}"`);
  }

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  }

  const groupedByAisle = useMemo(() => {
    const map = new Map<string, GroceryItem[]>();
    for (const item of items) {
      const aisle = item.aisle || "Pantry";
      const list = map.get(aisle) || [];
      list.push(item);
      map.set(aisle, list);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => sortAisleOrder(a, b))
      .map(([aisle, list]) => ({
        aisle,
        items: [...list].sort((a, b) => Number(a.checked) - Number(b.checked)),
      }));
  }, [items]);

  const totalCount = items.length;
  const checkedCount = items.filter((i) => i.checked).length;

  async function handleAddManual(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setAdding(true);
    try {
      const parsedQty = newQty.trim() ? Number(newQty) : null;
      const resolvedAisle = aisleManuallySet
        ? newAisle
        : guessAisle(newName, learnedAisles);
      const updated = await addOrMergeGroceryItems([
        {
          name: newName.trim(),
          quantity: parsedQty !== null && !Number.isNaN(parsedQty) ? parsedQty : null,
          unit: newUnit,
          aisle: resolvedAisle,
        },
      ]);
      // Remember this item -> aisle for all users
      rememberItemAisles([{ name: newName.trim(), aisle: resolvedAisle }]).catch(
        () => {}
      );
      setLearnedAisles((prev) => ({
        ...prev,
        [normalizeName(newName)]: resolvedAisle,
      }));
      setItems(updated);
      setNewName("");
      setNewQty("");
      setNewUnit("");
      setNewAisle("Pantry");
      setAisleManuallySet(false);
    } finally {
      setAdding(false);
    }
  }

  async function handleToggle(item: GroceryItem) {
    const next = !item.checked;
    // Optimistic update for instant feel in grocery store
    setItems((prev) =>
      prev.map((g) => (g.id === item.id ? { ...g, checked: next } : g))
    );
    try {
      await toggleGroceryItem(item.id, next);
    } catch {
      // Revert on failure
      setItems((prev) =>
        prev.map((g) => (g.id === item.id ? { ...g, checked: !next } : g))
      );
    }
  }

  async function handleDelete(id: string) {
    setItems((prev) => prev.filter((g) => g.id !== id));
    await deleteGroceryItem(id);
  }

  async function handleClearChecked() {
    setItems((prev) => prev.filter((g) => !g.checked));
    await clearCheckedGroceryItems();
    showToast("Cleared checked items");
  }

  async function handleClearAll() {
    if (!window.confirm("Clear your entire grocery list?")) return;
    setItems([]);
    await clearAllGroceryItems();
    showToast("Grocery list cleared");
  }

  async function handleImportSelectedRecipes() {
    const chosen = recipes.filter((r) => selectedRecipeIds[r.id]);
    if (chosen.length === 0) return;
    setAddingRecipes(true);
    try {
      let latest = items;
      for (const r of chosen) {
        latest = await addRecipeToGroceryList(r, 1);
      }
      setItems(latest);
      setSelectedRecipeIds({});
      setPickerOpen(false);
      showToast(
        `Merged ingredients from ${chosen.length} ${
          chosen.length === 1 ? "recipe" : "recipes"
        }`
      );
    } finally {
      setAddingRecipes(false);
    }
  }

  return (
    <div className="space-y-4">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-sm w-[92%] rounded-2xl bg-stone-900 text-white text-xs font-medium px-4 py-3 shadow-lg text-center">
          {toast}
        </div>
      )}

      {/* Header */}
      <header className="flex items-center justify-between pt-1 gap-2">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white border border-stone-200 text-stone-600 hover:border-terracotta-400 mb-1 transition"
          >
            {listInfo.isCustomShared ? (
              <>
                <Users className="w-3 h-3 text-sage-600" />
                <span>Shared: {listInfo.code}</span>
              </>
            ) : (
              <>
                <Lock className="w-3 h-3 text-stone-400" />
                <span>Private List · Share</span>
              </>
            )}
          </button>
          <h1 className="text-2xl font-bold text-stone-900">Grocery List</h1>
        </div>
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="shrink-0 inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-2xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-xs font-semibold shadow-sm transition"
        >
          <BookPlus className="w-4 h-4" />
          From Recipes
        </button>
      </header>

      {/* Progress & Bulk Actions */}
      {totalCount > 0 && (
        <div className="bg-white rounded-2xl border border-stone-200/80 p-3.5 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-stone-700">
              {checkedCount} of {totalCount} checked
            </span>
            <div className="flex items-center gap-3">
              {checkedCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearChecked}
                  className="font-semibold text-sage-600 hover:underline inline-flex items-center gap-1"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Clear Checked
                </button>
              )}
              <button
                type="button"
                onClick={handleClearAll}
                className="font-medium text-stone-400 hover:text-red-600"
              >
                Clear All
              </button>
            </div>
          </div>
          <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
            <div
              className="h-full bg-sage-500 rounded-full transition-all duration-300"
              style={{
                width: `${totalCount > 0 ? (checkedCount / totalCount) * 100 : 0}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Quick Add Staple Form */}
      <form
        onSubmit={handleAddManual}
        className="bg-white rounded-3xl border border-stone-200/80 p-3.5 shadow-sm space-y-2.5"
      >
        <div className="flex gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => {
              const val = e.target.value;
              setNewName(val);
              if (!val.trim()) {
                setAisleManuallySet(false);
                setNewAisle("Pantry");
              } else if (!aisleManuallySet) {
                setNewAisle(guessAisle(val, learnedAisles));
              }
            }}
            placeholder="Add item (auto-categorizes aisle)..."
            className="flex-1 min-h-[42px] px-3.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-terracotta-500"
          />
          <button
            type="submit"
            disabled={adding || !newName.trim()}
            aria-label="Add item"
            className="min-w-[44px] min-h-[42px] rounded-xl bg-stone-900 disabled:opacity-40 text-white flex items-center justify-center"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <input
            type="number"
            step="any"
            inputMode="decimal"
            value={newQty}
            onChange={(e) => setNewQty(e.target.value)}
            placeholder="Qty"
            className="min-h-[38px] px-2.5 rounded-xl border border-stone-200 text-xs"
          />
          <select
            value={newUnit}
            onChange={(e) => setNewUnit(e.target.value)}
            className="min-h-[38px] px-2 rounded-xl border border-stone-200 bg-white text-xs"
          >
            {COMMON_UNITS.map((u) => (
              <option key={u} value={u}>
                {u || "unit"}
              </option>
            ))}
          </select>
          <select
            value={newAisle}
            onChange={(e) => {
              setNewAisle(e.target.value);
              setAisleManuallySet(true);
            }}
            className="min-h-[38px] px-2 rounded-xl border border-stone-200 bg-white text-xs"
          >
            {AISLES.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>
      </form>

      {/* Aisle-Grouped List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div key={n} className="h-32 bg-white rounded-3xl animate-pulse" />
          ))}
        </div>
      ) : totalCount === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-200/80 p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-sage-50 text-sage-600 flex items-center justify-center mx-auto">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <h2 className="text-base font-semibold text-stone-900">
            Your grocery list is empty
          </h2>
          <p className="text-sm text-stone-500">
            Tap <strong>From Recipes</strong> to pick meals for the week, or add
            staples above.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {groupedByAisle.map(({ aisle, items: aisleItems }) => (
            <section
              key={aisle}
              className="bg-white rounded-3xl border border-stone-200/80 overflow-hidden shadow-sm"
            >
              <div className="px-4 py-2.5 bg-stone-50 border-b border-stone-100 flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-stone-600">
                  {aisle}
                </h2>
                <span className="text-[11px] font-semibold text-stone-400">
                  {aisleItems.filter((i) => !i.checked).length} left
                </span>
              </div>
              <ul className="divide-y divide-stone-100">
                {aisleItems.map((item) => {
                  const amt = formatAmount(item.quantity, item.unit);
                  return (
                    <li
                      key={item.id}
                      className="flex items-center gap-2 px-4 py-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => handleToggle(item)}
                        className="flex-1 flex items-center gap-3 text-left min-h-[38px]"
                      >
                        <span
                          className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition ${
                            item.checked
                              ? "bg-sage-500 border-sage-500 text-white"
                              : "border-stone-300 bg-white"
                          }`}
                        >
                          {item.checked && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-sm font-medium ${
                              item.checked
                                ? "line-through text-stone-400"
                                : "text-stone-900"
                            }`}
                          >
                            {amt && (
                              <span className="font-bold text-terracotta-700 mr-1.5">
                                {amt}
                              </span>
                            )}
                            {item.name}
                          </p>
                          {item.source_recipes.length > 0 && (
                            <p className="text-[11px] text-stone-400 truncate">
                              {item.source_recipes.join(" · ")}
                            </p>
                          )}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="p-2 text-stone-300 hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      {/* Share / Link Household List Modal */}
      {shareOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-stone-900">
                  Sync Grocery List
                </h2>
                <p className="text-xs text-stone-500">
                  Share a list with your spouse or household
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                className="w-9 h-9 rounded-full bg-stone-100 flex items-center justify-center text-stone-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="rounded-2xl bg-stone-50 border border-stone-200/80 p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-400">
                    Current List Code
                  </p>
                  <p className="text-sm font-bold text-[#0F2547] truncate">
                    {listInfo.code || "—"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-100 shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </button>
              </div>

              <form onSubmit={handleLinkSharedCode} className="space-y-2.5">
                <label className="block text-xs font-semibold text-stone-700">
                  Enter a Household Code to share a list
                </label>
                <input
                  type="text"
                  value={shareCodeInput}
                  onChange={(e) => {
                    setShareCodeInput(e.target.value);
                    setShareError(null);
                  }}
                  placeholder="e.g., matt-abby"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-terracotta-500"
                />
                <p className="text-[11px] text-stone-500">
                  Anyone who enters the exact same code sees and edits the same
                  grocery list. Recipes remain shared globally.
                </p>
                {shareError && (
                  <p className="text-xs text-red-600">{shareError}</p>
                )}
                <button
                  type="submit"
                  className="w-full min-h-[46px] rounded-2xl bg-[#0F2547] hover:opacity-95 text-white text-sm font-semibold transition"
                >
                  Use Shared Code
                </button>
              </form>

              {listInfo.isCustomShared && (
                <button
                  type="button"
                  onClick={handleSwitchToPrivate}
                  className="w-full py-2 text-xs font-semibold text-stone-500 hover:text-stone-800"
                >
                  Unlink and start a new private list
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Multi-Recipe Picker Modal */}
      {pickerOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl max-h-[82vh] flex flex-col shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-stone-900">
                  Add from Recipes
                </h2>
                <p className="text-xs text-stone-500">
                  Duplicate ingredients automatically combine
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="w-9 h-9 rounded-full bg-stone-100 flex items-center justify-center text-stone-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {recipes.map((r) => {
                const selected = Boolean(selectedRecipeIds[r.id]);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() =>
                      setSelectedRecipeIds((prev) => ({
                        ...prev,
                        [r.id]: !prev[r.id],
                      }))
                    }
                    className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between gap-3 transition ${
                      selected
                        ? "border-terracotta-500 bg-terracotta-50/50"
                        : "border-stone-200 bg-white"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-stone-900 truncate">
                        {r.title}
                      </p>
                      <p className="text-xs text-stone-500">
                        {(r.ingredients || []).length} ingredients · {r.meal_type}
                      </p>
                    </div>
                    <span
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        selected
                          ? "bg-terracotta-500 border-terracotta-500 text-white"
                          : "border-stone-300"
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="p-4 border-t border-stone-100 bg-stone-50 safe-bottom">
              <button
                type="button"
                disabled={
                  addingRecipes ||
                  Object.values(selectedRecipeIds).filter(Boolean).length === 0
                }
                onClick={handleImportSelectedRecipes}
                className="w-full min-h-[48px] rounded-2xl bg-terracotta-500 hover:bg-terracotta-600 disabled:opacity-40 text-white font-semibold text-sm transition"
              >
                {addingRecipes
                  ? "Merging..."
                  : `Add ${
                      Object.values(selectedRecipeIds).filter(Boolean).length
                    } Selected`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
