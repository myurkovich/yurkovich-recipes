"use client";

import {
  deleteCookLog,
  fetchHouseholdSettings,
  fetchRecipes,
  updateHouseholdSettings,
} from "@/lib/data-store";
import { getAverageRating, HouseholdSettings, Recipe } from "@/lib/types";
import {
  Calendar,
  Flame,
  Heart,
  Settings,
  Sparkles,
  Star,
  Trash2,
  Trophy,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

export default function StatsPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [settings, setSettings] = useState<HouseholdSettings>({
    id: 1,
    household_name: "Our Kitchen",
    partner_a_name: "Husband",
    partner_b_name: "Wife",
  });
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchRecipes(), fetchHouseholdSettings()])
      .then(([r, s]) => {
        setRecipes(r);
        setSettings(s);
      })
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const allLogs = recipes.flatMap((r) =>
      (r.cook_logs || []).map((log) => ({
        ...log,
        recipeTitle: r.title,
      }))
    );
    allLogs.sort(
      (a, b) =>
        new Date(b.cooked_at).getTime() - new Date(a.cooked_at).getTime()
    );

    const rated = recipes
      .map((r) => ({ recipe: r, avg: getAverageRating(r) }))
      .filter((x): x is { recipe: Recipe; avg: number } => x.avg !== null)
      .sort((a, b) => b.avg - a.avg);

    const overallAvg =
      rated.length > 0
        ? rated.reduce((s, x) => s + x.avg, 0) / rated.length
        : null;

    const mostCooked = [...recipes]
      .filter((r) => (r.cook_logs?.length || 0) > 0)
      .sort((a, b) => (b.cook_logs?.length || 0) - (a.cook_logs?.length || 0))
      .slice(0, 5);

    const maxCooks = mostCooked[0]?.cook_logs?.length || 1;

    const cutoff21Days = Date.now() - 21 * 86400000;
    const neglectedFavorites = rated
      .filter(({ recipe, avg }) => {
        if (avg < 4) return false;
        const last = recipe.cook_logs?.[0]?.cooked_at;
        return !last || new Date(last).getTime() < cutoff21Days;
      })
      .slice(0, 4);

    return {
      totalRecipes: recipes.length,
      totalMealsCooked: allLogs.length,
      favoritesCount: recipes.filter((r) => r.is_favorite).length,
      overallAvg,
      topRated: rated.slice(0, 5),
      mostCooked,
      maxCooks,
      neglectedFavorites,
      recentLogs: allLogs.slice(0, 10),
    };
  }, [recipes]);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const saved = await updateHouseholdSettings({
        household_name: settings.household_name.trim() || "Our Kitchen",
        partner_a_name: settings.partner_a_name.trim() || "Husband",
        partner_b_name: settings.partner_b_name.trim() || "Wife",
      });
      setSettings(saved);
      setToast("Household names saved");
      setTimeout(() => setToast(null), 2200);
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleRemoveLog(logId: string) {
    await deleteCookLog(logId);
    setRecipes((prev) =>
      prev.map((r) => ({
        ...r,
        cook_logs: (r.cook_logs || []).filter((l) => l.id !== logId),
      }))
    );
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
          {settings.household_name}
        </p>
        <h1 className="text-2xl font-bold text-stone-900">Favorite Stats</h1>
      </header>

      {/* KPI Grid */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-white rounded-3xl border border-stone-200/80 p-3.5 text-center shadow-sm">
          <p className="text-2xl font-bold text-stone-900">
            {loading ? "–" : stats.totalRecipes}
          </p>
          <p className="text-[11px] font-medium text-stone-500 mt-0.5">
            Recipes
          </p>
        </div>
        <div className="bg-white rounded-3xl border border-stone-200/80 p-3.5 text-center shadow-sm">
          <p className="text-2xl font-bold text-terracotta-600">
            {loading ? "–" : stats.totalMealsCooked}
          </p>
          <p className="text-[11px] font-medium text-stone-500 mt-0.5">
            Meals Made
          </p>
        </div>
        <div className="bg-white rounded-3xl border border-stone-200/80 p-3.5 text-center shadow-sm">
          <p className="text-2xl font-bold text-amber-500">
            {loading
              ? "–"
              : stats.overallAvg !== null
              ? stats.overallAvg.toFixed(1)
              : "–"}
          </p>
          <p className="text-[11px] font-medium text-stone-500 mt-0.5">
            Avg Rating
          </p>
        </div>
      </div>

      {/* Top Rated */}
      <section className="bg-white rounded-3xl border border-stone-200/80 p-4 shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-amber-500" />
          <h2 className="text-sm font-bold text-stone-900">Top Rated</h2>
        </div>
        {stats.topRated.length === 0 ? (
          <p className="text-xs text-stone-400">
            Rate recipes to see your household leaderboard.
          </p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {stats.topRated.map(({ recipe, avg }, idx) => (
              <li key={recipe.id} className="py-2.5 flex items-center gap-3">
                <span className="w-6 text-xs font-bold text-stone-400">
                  #{idx + 1}
                </span>
                <Link
                  href={`/recipes/${recipe.id}`}
                  className="flex-1 min-w-0"
                >
                  <p className="text-sm font-semibold text-stone-900 truncate">
                    {recipe.title}
                  </p>
                  <p className="text-[11px] text-stone-500">
                    {settings.partner_a_name}: {recipe.rating_partner_a ?? "–"}★ ·{" "}
                    {settings.partner_b_name}: {recipe.rating_partner_b ?? "–"}★
                  </p>
                </Link>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold shrink-0">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {avg.toFixed(1)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Most Cooked */}
      <section className="bg-white rounded-3xl border border-stone-200/80 p-4 shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <Flame className="w-4 h-4 text-terracotta-500" />
          <h2 className="text-sm font-bold text-stone-900">Most Cooked</h2>
        </div>
        {stats.mostCooked.length === 0 ? (
          <p className="text-xs text-stone-400">
            Tap &quot;We Made This!&quot; on any recipe to track frequency.
          </p>
        ) : (
          <div className="space-y-3">
            {stats.mostCooked.map((r) => {
              const count = r.cook_logs?.length || 0;
              const pct = Math.max(12, Math.round((count / stats.maxCooks) * 100));
              return (
                <Link
                  key={r.id}
                  href={`/recipes/${r.id}`}
                  className="block space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-stone-800 truncate pr-2">
                      {r.title}
                    </span>
                    <span className="font-bold text-terracotta-600 shrink-0">
                      {count}×
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                    <div
                      className="h-full bg-terracotta-500 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Neglected Favorites */}
      {stats.neglectedFavorites.length > 0 && (
        <section className="bg-terracotta-50/60 rounded-3xl border border-terracotta-100 p-4 space-y-2.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-terracotta-600" />
            <h2 className="text-sm font-bold text-stone-900">
              Due for a Comeback
            </h2>
          </div>
          <p className="text-xs text-stone-600">
            4+ star favorites you haven&apos;t made in 3+ weeks:
          </p>
          <div className="flex flex-wrap gap-2">
            {stats.neglectedFavorites.map(({ recipe }) => (
              <Link
                key={recipe.id}
                href={`/recipes/${recipe.id}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-terracotta-200 text-xs font-semibold text-stone-800 hover:border-terracotta-400"
              >
                <Heart className="w-3 h-3 fill-terracotta-500 text-terracotta-500" />
                {recipe.title}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Recent Cook Log */}
      <section className="bg-white rounded-3xl border border-stone-200/80 p-4 shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-sage-600" />
          <h2 className="text-sm font-bold text-stone-900">Recent Meals</h2>
        </div>
        {stats.recentLogs.length === 0 ? (
          <p className="text-xs text-stone-400">No meals logged yet.</p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {stats.recentLogs.map((log) => (
              <li
                key={log.id}
                className="py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <Link
                    href={`/recipes/${log.recipe_id}`}
                    className="text-sm font-semibold text-stone-800 hover:text-terracotta-600 truncate block"
                  >
                    {log.recipeTitle}
                  </Link>
                  <p className="text-[11px] text-stone-400">
                    {new Date(log.cooked_at).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                    {log.notes ? ` · ${log.notes}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveLog(log.id)}
                  aria-label="Delete log"
                  className="p-1.5 text-stone-300 hover:text-red-500 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Household Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white rounded-3xl border border-stone-200/80 p-4 shadow-sm space-y-3"
      >
        <div className="flex items-center gap-2">
          <Settings className="w-4 h-4 text-stone-500" />
          <h2 className="text-sm font-bold text-stone-900">
            Household Settings
          </h2>
        </div>
        <div>
          <label className="block text-xs font-medium text-stone-500 mb-1">
            Kitchen / App Title
          </label>
          <input
            type="text"
            value={settings.household_name}
            onChange={(e) =>
              setSettings((s) => ({ ...s, household_name: e.target.value }))
            }
            className="w-full min-h-[40px] px-3 rounded-xl border border-stone-300 text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-stone-500 mb-1">
              Person 1 Name
            </label>
            <input
              type="text"
              value={settings.partner_a_name}
              onChange={(e) =>
                setSettings((s) => ({ ...s, partner_a_name: e.target.value }))
              }
              className="w-full min-h-[40px] px-3 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-500 mb-1">
              Person 2 Name
            </label>
            <input
              type="text"
              value={settings.partner_b_name}
              onChange={(e) =>
                setSettings((s) => ({ ...s, partner_b_name: e.target.value }))
              }
              className="w-full min-h-[40px] px-3 rounded-xl border border-stone-300 text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={savingSettings}
          className="w-full min-h-[42px] rounded-2xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold transition"
        >
          {savingSettings ? "Saving..." : "Save Names"}
        </button>
      </form>
    </div>
  );
}
