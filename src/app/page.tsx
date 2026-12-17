"use client";

import { addRecipeToGroceryList, fetchRecipes } from "@/lib/data-store";
import {
  getAverageRating,
  getTotalMinutes,
  KITCHEN_NAME,
  Recipe,
} from "@/lib/types";
import {
  AlertCircle,
  Check,
  Clock,
  Flame,
  Heart,
  Plus,
  Search,
  ShoppingCart,
  Star,
  UtensilsCrossed,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

const FILTERS = [
  "All",
  "Favorites",
  "Dinner",
  "Breakfast",
  "Lunch",
  "Quick ≤30m",
] as const;

type FilterTab = (typeof FILTERS)[number];

export default function RecipesPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterTab>("All");
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setLoadError(null);
        const rList = await fetchRecipes();
        if (mounted) {
          setRecipes(rList);
        }
      } catch (err) {
        console.error(err);
        if (mounted) {
          setLoadError(
            err instanceof Error
              ? err.message
              : "Could not load recipes from Supabase."
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recipes.filter((r) => {
      if (activeFilter === "Favorites" && !r.is_favorite) return false;
      if (
        (activeFilter === "Dinner" ||
          activeFilter === "Breakfast" ||
          activeFilter === "Lunch") &&
        r.meal_type !== activeFilter
      ) {
        return false;
      }
      if (activeFilter === "Quick ≤30m" && getTotalMinutes(r) > 30) {
        return false;
      }
      if (!q) return true;
      const inTitle = r.title.toLowerCase().includes(q);
      const inTags = r.tags.some((t) => t.toLowerCase().includes(q));
      const inProtein = r.protein.toLowerCase().includes(q);
      const inIng = (r.ingredients || []).some((i) =>
        i.name.toLowerCase().includes(q)
      );
      const inAuthor = (r.created_by || "").toLowerCase().includes(q);
      return inTitle || inTags || inProtein || inIng || inAuthor;
    });
  }, [recipes, search, activeFilter]);

  async function handleQuickAddGrocery(
    e: React.MouseEvent,
    recipe: Recipe
  ) {
    e.preventDefault();
    e.stopPropagation();
    try {
      await addRecipeToGroceryList(recipe, 1);
      setAddedIds((prev) => ({ ...prev, [recipe.id]: true }));
      setToast(`Added ${recipe.title} ingredients to Grocery List`);
      setTimeout(() => {
        setAddedIds((prev) => ({ ...prev, [recipe.id]: false }));
      }, 2200);
      setTimeout(() => setToast(null), 2600);
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Could not add ingredients");
    }
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2.5">
          <img
            src="/simmer-icon.png"
            alt="Simmer"
            className="w-10 h-10 object-contain shrink-0"
          />
          <div>
            <h1 className="text-2xl font-bold text-[#0F2547] leading-none">
              {KITCHEN_NAME}
            </h1>
            <p className="text-[11px] font-medium text-stone-400 mt-0.5">
              by YurkWorks
            </p>
          </div>
        </div>
        <Link
          href="/recipes/new"
          className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-2xl bg-terracotta-500 hover:bg-terracotta-600 active:scale-95 text-white text-sm font-semibold shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          New
        </Link>
      </header>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search recipes, ingredients, or tags..."
          className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl bg-white border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-terracotta-500 shadow-sm"
        />
      </div>

      {/* Filter Chips */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
        {FILTERS.map((f) => {
          const active = activeFilter === f;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setActiveFilter(f)}
              className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-semibold transition ${
                active
                  ? "bg-stone-900 text-white shadow-sm"
                  : "bg-white text-stone-600 border border-stone-200 hover:border-stone-300"
              }`}
            >
              {f}
            </button>
          );
        })}
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-sm w-[92%] rounded-2xl bg-stone-900 text-white text-xs font-medium px-4 py-3 shadow-lg text-center">
          {toast}
        </div>
      )}

      {/* Load Error Banner */}
      {loadError && (
        <div className="rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs px-4 py-3 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <div>
            <p className="font-semibold">Could not load saved recipes</p>
            <p className="mt-0.5 text-red-700">{loadError}</p>
          </div>
        </div>
      )}

      {/* Recipe List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-28 rounded-3xl bg-white border border-stone-200/70 animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 && !loadError ? (
        <div className="bg-white rounded-3xl border border-stone-200/80 p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-terracotta-50 text-terracotta-600 flex items-center justify-center mx-auto">
            <UtensilsCrossed className="w-6 h-6" />
          </div>
          <h2 className="text-base font-semibold text-stone-900">
            No recipes found
          </h2>
          <p className="text-sm text-stone-500">
            {search || activeFilter !== "All"
              ? "Try clearing your search or switching filters."
              : "Add your first family recipe to get started."}
          </p>
          <Link
            href="/recipes/new"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-terracotta-500 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Add Recipe
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((recipe) => {
            const avg = getAverageRating(recipe);
            const totalMin = getTotalMinutes(recipe);
            const cookCount = recipe.cook_logs?.length || 0;
            const justAdded = addedIds[recipe.id];

            return (
              <Link
                key={recipe.id}
                href={`/recipes/${recipe.id}`}
                className="block bg-white rounded-3xl border border-stone-200/80 p-4 shadow-sm hover:border-terracotta-300 active:scale-[0.99] transition"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-terracotta-50 text-terracotta-700">
                        {recipe.meal_type}
                      </span>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-stone-100 text-stone-600">
                        {recipe.protein}
                      </span>
                      {recipe.is_favorite && (
                        <Heart className="w-3.5 h-3.5 fill-terracotta-500 text-terracotta-500 ml-0.5" />
                      )}
                    </div>
                    <h2 className="text-base font-bold text-stone-900 truncate">
                      {recipe.title}
                    </h2>
                    {recipe.description && (
                      <p className="text-xs text-stone-500 line-clamp-2 mt-0.5">
                        {recipe.description}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => handleQuickAddGrocery(e, recipe)}
                    aria-label={`Add ${recipe.title} to grocery list`}
                    className={`shrink-0 min-w-[42px] min-h-[42px] rounded-2xl flex items-center justify-center border transition ${
                      justAdded
                        ? "bg-sage-500 border-sage-500 text-white"
                        : "bg-stone-50 border-stone-200 text-stone-600 hover:bg-terracotta-50 hover:text-terracotta-600 hover:border-terracotta-200"
                    }`}
                  >
                    {justAdded ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <ShoppingCart className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-4 mt-3 pt-2.5 border-t border-stone-100 text-xs text-stone-500">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-stone-400" />
                    {totalMin}m
                  </span>
                  {avg !== null && (
                    <span className="inline-flex items-center gap-1 font-medium text-stone-700">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {avg.toFixed(1)}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 text-terracotta-400" />
                    Made {cookCount}×
                  </span>
                  {recipe.created_by && (
                    <span className="ml-auto text-[11px] font-medium text-stone-400 truncate max-w-[120px]">
                      By {recipe.created_by}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
