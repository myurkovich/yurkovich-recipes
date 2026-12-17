"use client";

import { addRecipeToGroceryList, fetchRecipes } from "@/lib/data-store";
import { getPersonalFavoriteIds } from "@/lib/personal-store";
import {
  getTotalMinutes,
  MEAL_TYPES,
  PROTEINS,
  Recipe,
} from "@/lib/types";
import {
  Clock,
  Dices,
  ExternalLink,
  RotateCcw,
  ShoppingCart,
  Heart,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

export default function RandomizerPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const [mealType, setMealType] = useState<string>("All");
  const [protein, setProtein] = useState<string>("All");
  const [maxMinutes, setMaxMinutes] = useState<number>(0); // 0 = any
  const [favoritesOnly, setFavoritesOnly] = useState<boolean>(false);
  const [notRecentOnly, setNotRecentOnly] = useState<boolean>(false);

  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<Recipe | null>(null);
  const [skippedIds, setSkippedIds] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    fetchRecipes()
      .then((list) => {
        setRecipes(list);
        setFavoriteIds(getPersonalFavoriteIds());
      })
      .finally(() => setLoading(false));
  }, []);

  const candidates = useMemo(() => {
    const cutoff = Date.now() - 14 * 86400000;
    return recipes.filter((r) => {
      if (mealType !== "All" && r.meal_type !== mealType) return false;
      if (protein !== "All" && r.protein !== protein) return false;
      if (maxMinutes > 0 && getTotalMinutes(r) > maxMinutes) return false;
      if (favoritesOnly && !favoriteIds.has(r.id)) return false;
      if (notRecentOnly) {
        const lastCook = r.cook_logs?.[0]?.cooked_at;
        if (lastCook && new Date(lastCook).getTime() > cutoff) return false;
      }
      return true;
    });
  }, [recipes, favoriteIds, mealType, protein, maxMinutes, favoritesOnly, notRecentOnly]);

  function spin(excludeCurrent = false) {
    const nextSkipped =
      excludeCurrent && winner ? [...skippedIds, winner.id] : skippedIds;

    let pool = candidates.filter((c) => !nextSkipped.includes(c.id));
    let resetSkipped = nextSkipped;

    if (pool.length === 0 && candidates.length > 0) {
      // All candidates seen — reset skipped list automatically
      pool = candidates;
      resetSkipped = [];
    }

    if (pool.length === 0) {
      setWinner(null);
      return;
    }

    setSkippedIds(resetSkipped);
    setSpinning(true);

    // Quick tactile shuffle effect
    let ticks = 0;
    const maxTicks = Math.min(10, Math.max(5, pool.length * 2));
    const interval = setInterval(() => {
      const preview = pool[Math.floor(Math.random() * pool.length)];
      setWinner(preview);
      ticks += 1;
      if (ticks >= maxTicks) {
        clearInterval(interval);
        const finalPick = pool[Math.floor(Math.random() * pool.length)];
        setWinner(finalPick);
        setSpinning(false);
      }
    }, 65);
  }

  async function handleAddWinnerToGrocery() {
    if (!winner) return;
    await addRecipeToGroceryList(winner, 1);
    setToast(`Added ${winner.title} ingredients to Grocery List`);
    setTimeout(() => setToast(null), 2400);
  }

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-sm w-[92%] rounded-2xl bg-stone-900 text-white text-xs font-medium px-4 py-3 shadow-lg text-center">
          {toast}
        </div>
      )}

      <header className="pt-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-terracotta-600">
          Meal Picker
        </p>
        <h1 className="text-2xl font-bold text-stone-900">
          What Should We Eat?
        </h1>
      </header>

      {/* Filter Controls */}
      <section className="bg-white rounded-3xl border border-stone-200/80 p-4 shadow-sm space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-stone-500 mb-1">
              Meal Type
            </label>
            <select
              value={mealType}
              onChange={(e) => {
                setMealType(e.target.value);
                setSkippedIds([]);
              }}
              className="w-full min-h-[42px] px-3 rounded-xl border border-stone-300 bg-white text-sm"
            >
              <option value="All">Any Meal</option>
              {MEAL_TYPES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-500 mb-1">
              Protein
            </label>
            <select
              value={protein}
              onChange={(e) => {
                setProtein(e.target.value);
                setSkippedIds([]);
              }}
              className="w-full min-h-[42px] px-3 rounded-xl border border-stone-300 bg-white text-sm"
            >
              <option value="All">Any Protein</option>
              {PROTEINS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-stone-500 mb-1">
              Max Time
            </label>
            <select
              value={maxMinutes}
              onChange={(e) => {
                setMaxMinutes(Number(e.target.value));
                setSkippedIds([]);
              }}
              className="w-full min-h-[42px] px-3 rounded-xl border border-stone-300 bg-white text-sm"
            >
              <option value={0}>Any Time</option>
              <option value={20}>20 min or less</option>
              <option value={30}>30 min or less</option>
              <option value={45}>45 min or less</option>
              <option value={60}>60 min or less</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-500 mb-1">
              Collection
            </label>
            <select
              value={favoritesOnly ? "favorites" : "all"}
              onChange={(e) => {
                setFavoritesOnly(e.target.value === "favorites");
                setSkippedIds([]);
              }}
              className="w-full min-h-[42px] px-3 rounded-xl border border-stone-300 bg-white text-sm"
            >
              <option value="all">All Recipes</option>
              <option value="favorites">Favorites Only</option>
            </select>
          </div>
        </div>

        <label className="flex items-center justify-between pt-1 cursor-pointer">
          <span className="text-sm font-medium text-stone-700">
            Haven&apos;t made in 14+ days
          </span>
          <input
            type="checkbox"
            checked={notRecentOnly}
            onChange={(e) => {
              setNotRecentOnly(e.target.checked);
              setSkippedIds([]);
            }}
            className="w-5 h-5 accent-terracotta-500 rounded"
          />
        </label>

        <p className="text-xs text-stone-400">
          {loading
            ? "Loading recipes..."
            : `${candidates.length} matching ${
                candidates.length === 1 ? "recipe" : "recipes"
              }`}
        </p>
      </section>

      {/* Big Spin Button */}
      <button
        type="button"
        disabled={spinning || candidates.length === 0}
        onClick={() => spin(false)}
        className="w-full min-h-[56px] rounded-3xl bg-terracotta-500 hover:bg-terracotta-600 active:scale-[0.98] disabled:opacity-40 text-white text-base font-bold shadow-md flex items-center justify-center gap-2.5 transition"
      >
        <Dices className={`w-5 h-5 ${spinning ? "animate-spin" : ""}`} />
        {spinning ? "Picking..." : "Spin for a Meal"}
      </button>

      {/* Winner Card */}
      {winner && (
        <section
          className={`bg-white rounded-3xl border-2 p-5 shadow-md space-y-4 transition ${
            spinning ? "border-amber-300 scale-[0.99]" : "border-terracotta-500"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-terracotta-600">
              <Sparkles className="w-3.5 h-3.5" />
              Tonight&apos;s Pick
            </span>
            <span className="text-xs text-stone-500 inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {getTotalMinutes(winner)} min
            </span>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-stone-900">
              {winner.title}
            </h2>
            {winner.description && (
              <p className="text-sm text-stone-600 mt-1">
                {winner.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-terracotta-50 text-terracotta-700 font-semibold">
              {winner.meal_type}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-stone-100 text-stone-700 font-medium">
              {winner.protein}
            </span>
            {favoriteIds.has(winner.id) && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-terracotta-50 text-terracotta-700 font-semibold">
                <Heart className="w-3.5 h-3.5 fill-terracotta-500 text-terracotta-500" />
                Favorite
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <Link
              href={`/recipes/${winner.id}`}
              className="min-h-[46px] rounded-2xl bg-stone-900 text-white text-sm font-semibold flex items-center justify-center gap-1.5"
            >
              View & Cook
              <ExternalLink className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={handleAddWinnerToGrocery}
              className="min-h-[46px] rounded-2xl bg-sage-500 text-white text-sm font-semibold flex items-center justify-center gap-1.5"
            >
              <ShoppingCart className="w-4 h-4" />
              Add Groceries
            </button>
          </div>

          {candidates.length > 1 && (
            <button
              type="button"
              disabled={spinning}
              onClick={() => spin(true)}
              className="w-full min-h-[40px] rounded-2xl text-xs font-semibold text-stone-500 hover:text-stone-800 flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Not feeling this — Spin Again
            </button>
          )}
        </section>
      )}
    </div>
  );
}
