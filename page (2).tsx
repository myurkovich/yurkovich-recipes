"use client";

import { StarRating } from "@/components/StarRating";
import {
  addRecipeToGroceryList,
  deleteRecipe,
  fetchHouseholdSettings,
  fetchRecipeById,
  logRecipeCooked,
  updateRecipeRatings,
} from "@/lib/data-store";
import { formatAmount } from "@/lib/grocery-utils";
import {
  getAverageRating,
  getTotalMinutes,
  HouseholdSettings,
  Recipe,
} from "@/lib/types";
import {
  Check,
  ChefHat,
  ChevronLeft,
  Clock,
  ExternalLink,
  Flame,
  Heart,
  Pencil,
  ShoppingCart,
  Sun,
  Trash2,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const MULTIPLIERS = [0.5, 1, 2, 3];

export default function RecipeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params.id || "");

  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [settings, setSettings] = useState<HouseholdSettings>({
    id: 1,
    household_name: "Our Kitchen",
    partner_a_name: "Husband",
    partner_b_name: "Wife",
  });
  const [loading, setLoading] = useState(true);
  const [multiplier, setMultiplier] = useState(1);
  const [checkedIngs, setCheckedIngs] = useState<Record<string, boolean>>({});
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [cookMode, setCookMode] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [loggingCook, setLoggingCook] = useState(false);
  const [cookNote, setCookNote] = useState("");
  const [showNoteBox, setShowNoteBox] = useState(false);

  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const [r, s] = await Promise.all([
          fetchRecipeById(id),
          fetchHouseholdSettings(),
        ]);
        if (mounted) {
          setRecipe(r);
          setSettings(s);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    if (id) load();
    return () => {
      mounted = false;
    };
  }, [id]);

  // Keep iPhone screen awake when Cook Mode is active
  useEffect(() => {
    let active = true;
    async function syncWakeLock() {
      if (cookMode && typeof navigator !== "undefined" && "wakeLock" in navigator) {
        try {
          const nav = navigator as Navigator & {
            wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
          };
          const lock = await nav.wakeLock?.request("screen");
          if (active && lock) wakeLockRef.current = lock;
        } catch {
          // Wake Lock may be unavailable in some browsers
        }
      } else if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    }
    syncWakeLock();
    return () => {
      active = false;
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [cookMode]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  async function handleToggleFavorite() {
    if (!recipe) return;
    const next = !recipe.is_favorite;
    setRecipe({ ...recipe, is_favorite: next });
    await updateRecipeRatings(recipe.id, { is_favorite: next });
  }

  async function handleRate(
    field: "rating_partner_a" | "rating_partner_b",
    value: number
  ) {
    if (!recipe) return;
    setRecipe({ ...recipe, [field]: value });
    await updateRecipeRatings(recipe.id, { [field]: value });
    showToast("Rating saved");
  }

  async function handleAddToGrocery() {
    if (!recipe) return;
    await addRecipeToGroceryList(recipe, multiplier);
    showToast(
      `Added ${multiplier}× ${recipe.title} ingredients to Grocery List`
    );
  }

  async function handleWeMadeThis() {
    if (!recipe) return;
    setLoggingCook(true);
    try {
      const log = await logRecipeCooked(recipe.id, cookNote);
      setRecipe({
        ...recipe,
        cook_logs: [log, ...(recipe.cook_logs || [])],
      });
      setCookNote("");
      setShowNoteBox(false);
      showToast("Logged! Stats updated.");
    } finally {
      setLoggingCook(false);
    }
  }

  async function handleDelete() {
    if (!recipe) return;
    if (!window.confirm(`Delete "${recipe.title}"? This cannot be undone.`)) {
      return;
    }
    await deleteRecipe(recipe.id);
    router.push("/");
  }

  if (loading) {
    return (
      <div className="space-y-4 pt-2">
        <div className="h-10 w-32 bg-white rounded-2xl animate-pulse" />
        <div className="h-44 bg-white rounded-3xl animate-pulse" />
        <div className="h-64 bg-white rounded-3xl animate-pulse" />
      </div>
    );
  }

  if (!recipe) {
    return (
      <div className="bg-white rounded-3xl border border-stone-200 p-8 text-center space-y-3 mt-4">
        <p className="font-semibold text-stone-900">Recipe not found</p>
        <Link
          href="/"
          className="inline-block px-4 py-2 rounded-2xl bg-terracotta-500 text-white text-sm font-medium"
        >
          Back to Recipes
        </Link>
      </div>
    );
  }

  const avg = getAverageRating(recipe);
  const totalMin = getTotalMinutes(recipe);
  const cookCount = recipe.cook_logs?.length || 0;

  return (
    <div className="space-y-4 pb-8">
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-sm w-[92%] rounded-2xl bg-stone-900 text-white text-xs font-medium px-4 py-3 shadow-lg text-center">
          {toast}
        </div>
      )}

      {/* Top Bar */}
      <div className="flex items-center justify-between pt-1">
        <Link
          href="/"
          className="w-10 h-10 rounded-2xl bg-white border border-stone-200 flex items-center justify-center text-stone-700"
          aria-label="Back to recipes"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleFavorite}
            aria-label="Toggle favorite"
            className="w-10 h-10 rounded-2xl bg-white border border-stone-200 flex items-center justify-center"
          >
            <Heart
              className={`w-5 h-5 ${
                recipe.is_favorite
                  ? "fill-terracotta-500 text-terracotta-500"
                  : "text-stone-400"
              }`}
            />
          </button>
          <Link
            href={`/recipes/${recipe.id}/edit`}
            aria-label="Edit recipe"
            className="w-10 h-10 rounded-2xl bg-white border border-stone-200 flex items-center justify-center text-stone-700"
          >
            <Pencil className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={handleDelete}
            aria-label="Delete recipe"
            className="w-10 h-10 rounded-2xl bg-white border border-stone-200 flex items-center justify-center text-stone-400 hover:text-red-600"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Hero Card */}
      <section className="bg-white rounded-3xl border border-stone-200/80 overflow-hidden shadow-sm">
        {recipe.image_url && (
          <img
            src={recipe.image_url}
            alt={recipe.title}
            className="w-full h-48 object-cover"
          />
        )}
        <div className="p-5 space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-terracotta-50 text-terracotta-700">
              {recipe.meal_type}
            </span>
            <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700">
              {recipe.protein}
            </span>
            {recipe.tags.map((tag) => (
              <span
                key={tag}
                className="text-xs px-2.5 py-0.5 rounded-full bg-stone-50 border border-stone-200 text-stone-600"
              >
                {tag}
              </span>
            ))}
          </div>

          <h1 className="text-2xl font-bold text-stone-900 leading-tight">
            {recipe.title}
          </h1>

          {recipe.description && (
            <p className="text-sm text-stone-600">{recipe.description}</p>
          )}

          <div className="grid grid-cols-3 gap-2 pt-2">
            <div className="rounded-2xl bg-stone-50 p-2.5 text-center">
              <Clock className="w-4 h-4 text-terracotta-500 mx-auto mb-1" />
              <p className="text-xs font-bold text-stone-900">{totalMin} min</p>
              <p className="text-[10px] text-stone-500">
                {recipe.prep_minutes}p / {recipe.cook_minutes}c
              </p>
            </div>
            <div className="rounded-2xl bg-stone-50 p-2.5 text-center">
              <Users className="w-4 h-4 text-terracotta-500 mx-auto mb-1" />
              <p className="text-xs font-bold text-stone-900">
                {Math.round(recipe.servings * multiplier * 10) / 10}
              </p>
              <p className="text-[10px] text-stone-500">Servings</p>
            </div>
            <div className="rounded-2xl bg-stone-50 p-2.5 text-center">
              <Flame className="w-4 h-4 text-terracotta-500 mx-auto mb-1" />
              <p className="text-xs font-bold text-stone-900">{cookCount}×</p>
              <p className="text-[10px] text-stone-500">Cooked</p>
            </div>
          </div>

          {recipe.source_url && (
            <a
              href={recipe.source_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-terracotta-600 hover:underline pt-1"
            >
              Original recipe link <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </section>

      {/* Primary Action Buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handleAddToGrocery}
          className="min-h-[48px] rounded-2xl bg-terracotta-500 hover:bg-terracotta-600 active:scale-[0.98] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition"
        >
          <ShoppingCart className="w-4 h-4" />
          Add to Grocery
        </button>
        <button
          type="button"
          onClick={() => setShowNoteBox((v) => !v)}
          className="min-h-[48px] rounded-2xl bg-sage-500 hover:bg-sage-600 active:scale-[0.98] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition"
        >
          <ChefHat className="w-4 h-4" />
          We Made This!
        </button>
      </div>

      {showNoteBox && (
        <div className="bg-sage-50 border border-sage-100 rounded-3xl p-4 space-y-2.5">
          <p className="text-xs font-semibold text-sage-600">
            Log today&apos;s meal (optional note)
          </p>
          <input
            type="text"
            value={cookNote}
            onChange={(e) => setCookNote(e.target.value)}
            placeholder="e.g., Added extra garlic, loved it!"
            className="w-full min-h-[42px] px-3 rounded-xl border border-sage-200 bg-white text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNoteBox(false)}
              className="px-3 py-2 text-xs font-medium text-stone-600"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={loggingCook}
              onClick={handleWeMadeThis}
              className="px-4 py-2 rounded-xl bg-sage-500 text-white text-xs font-semibold"
            >
              {loggingCook ? "Logging..." : "Confirm Made"}
            </button>
          </div>
        </div>
      )}

      {/* His & Hers Ratings */}
      <section className="bg-white rounded-3xl border border-stone-200/80 p-4 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-stone-800">
            Household Ratings
          </h2>
          {avg !== null && (
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700">
              Avg {avg.toFixed(1)} ★
            </span>
          )}
        </div>
        <StarRating
          label={settings.partner_a_name}
          value={recipe.rating_partner_a}
          onChange={(v) => handleRate("rating_partner_a", v)}
        />
        <StarRating
          label={settings.partner_b_name}
          value={recipe.rating_partner_b}
          onChange={(v) => handleRate("rating_partner_b", v)}
        />
      </section>

      {/* Ingredients */}
      <section className="bg-white rounded-3xl border border-stone-200/80 p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-stone-900">Ingredients</h2>
          <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl">
            {MULTIPLIERS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMultiplier(m)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  multiplier === m
                    ? "bg-white text-terracotta-600 shadow-sm"
                    : "text-stone-500"
                }`}
              >
                {m}×
              </button>
            ))}
          </div>
        </div>

        {(recipe.ingredients || []).length === 0 ? (
          <p className="text-sm text-stone-400">No ingredients listed yet.</p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {(recipe.ingredients || []).map((ing) => {
              const checked = Boolean(checkedIngs[ing.id]);
              const scaledQty =
                ing.quantity !== null && ing.quantity !== undefined
                  ? Number(ing.quantity) * multiplier
                  : null;
              const amt = formatAmount(scaledQty, ing.unit);

              return (
                <li key={ing.id}>
                  <button
                    type="button"
                    onClick={() =>
                      setCheckedIngs((prev) => ({
                        ...prev,
                        [ing.id]: !prev[ing.id],
                      }))
                    }
                    className="w-full py-2.5 flex items-center gap-3 text-left"
                  >
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ${
                        checked
                          ? "bg-sage-500 border-sage-500 text-white"
                          : "border-stone-300 bg-white"
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <span
                      className={`flex-1 text-sm ${
                        checked
                          ? "line-through text-stone-400"
                          : "text-stone-800"
                      }`}
                    >
                      {amt && (
                        <strong className="font-semibold text-stone-900 mr-1.5">
                          {amt}
                        </strong>
                      )}
                      {ing.name}
                      {ing.notes && (
                        <span className="text-stone-400 text-xs ml-1.5">
                          ({ing.notes})
                        </span>
                      )}
                    </span>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-stone-100 text-stone-500 shrink-0">
                      {ing.aisle}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Instructions + Cook Mode */}
      <section className="bg-white rounded-3xl border border-stone-200/80 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-stone-900">Instructions</h2>
          <button
            type="button"
            onClick={() => setCookMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
              cookMode
                ? "bg-amber-500 text-white shadow-sm"
                : "bg-stone-100 text-stone-700 hover:bg-stone-200"
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            {cookMode ? "Cook Mode On" : "Cook Mode"}
          </button>
        </div>

        {recipe.instructions.length === 0 ? (
          <p className="text-sm text-stone-400">No instructions added yet.</p>
        ) : (
          <ol className="space-y-3">
            {recipe.instructions.map((step, idx) => {
              const done = Boolean(checkedSteps[idx]);
              return (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() =>
                      setCheckedSteps((prev) => ({
                        ...prev,
                        [idx]: !prev[idx],
                      }))
                    }
                    className={`w-full text-left p-3.5 rounded-2xl border transition flex items-start gap-3 ${
                      done
                        ? "bg-stone-50 border-stone-100 opacity-60"
                        : cookMode
                        ? "bg-cream border-terracotta-200"
                        : "bg-stone-50/60 border-stone-200/70"
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                        done
                          ? "bg-sage-500 text-white"
                          : "bg-terracotta-500 text-white"
                      }`}
                    >
                      {done ? <Check className="w-4 h-4" /> : idx + 1}
                    </span>
                    <span
                      className={`leading-relaxed ${
                        cookMode ? "text-base font-medium" : "text-sm"
                      } ${done ? "line-through text-stone-400" : "text-stone-800"}`}
                    >
                      {step}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
