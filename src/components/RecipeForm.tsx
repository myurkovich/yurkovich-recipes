"use client";

import {
  AISLES,
  COMMON_UNITS,
  MEAL_TYPES,
  PROTEINS,
  Recipe,
} from "@/lib/types";
import { guessAisle } from "@/lib/aisle-classifier";
import {
  fetchLearnedAisles,
  RecipeUpsertInput,
  rememberItemAisles,
} from "@/lib/data-store";
import {
  parseRecipeFromText,
  type ImportedRecipeData,
} from "@/lib/recipe-parser";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ClipboardPaste,
  FileText,
  Link2,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

const LAST_AUTHOR_KEY = "hr_last_author_v1";

function normalizeOptionalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function parseFlexibleQuantity(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;
  const mixed = s.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) {
    const den = Number(mixed[3]);
    if (den > 0) return Math.round((Number(mixed[1]) + Number(mixed[2]) / den) * 100) / 100;
  }
  const frac = s.match(/^(\d+)\/(\d+)$/);
  if (frac) {
    const den = Number(frac[2]);
    if (den > 0) return Math.round((Number(frac[1]) / den) * 100) / 100;
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}


interface IngredientDraft {
  name: string;
  quantity: string;
  unit: string;
  aisle: string;
  notes: string;
  aisleTouched?: boolean;
}

interface RecipeFormProps {
  initial?: Recipe;
  initialImportUrl?: string;
  submitLabel: string;
  onSubmit: (data: RecipeUpsertInput) => Promise<void>;
  onCancel: () => void;
}

export function RecipeForm({
  initial,
  initialImportUrl,
  submitLabel,
  onSubmit,
  onCancel,
}: RecipeFormProps) {
  const [title, setTitle] = useState(initial?.title || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [mealType, setMealType] = useState(initial?.meal_type || "Dinner");
  const [protein, setProtein] = useState(initial?.protein || "Chicken");
  const [prepMinutes, setPrepMinutes] = useState(
    String(initial?.prep_minutes ?? 15)
  );
  const [cookMinutes, setCookMinutes] = useState(
    String(initial?.cook_minutes ?? 25)
  );
  const [servings, setServings] = useState(String(initial?.servings ?? 4));
  const [tagsText, setTagsText] = useState((initial?.tags || []).join(", "));
  const [imageUrl, setImageUrl] = useState(initial?.image_url || "");
  const [sourceUrl, setSourceUrl] = useState(initial?.source_url || "");
  const [createdBy, setCreatedBy] = useState(initial?.created_by || "");

  // Quick Import state (2 tabs: Link + Smart Paste Recipe)
  const [importTab, setImportTab] = useState<"link" | "paste">("link");
  const [importUrl, setImportUrl] = useState(initialImportUrl || "");
  const [smartPasteText, setSmartPasteText] = useState("");
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const autoImportedRef = useRef(false);

  useEffect(() => {
    if (initial?.created_by) return;
    try {
      const saved = window.localStorage.getItem(LAST_AUTHOR_KEY);
      if (saved) setCreatedBy(saved);
    } catch {
      // ignore
    }
  }, [initial?.created_by]);

  const [learnedAisles, setLearnedAisles] = useState<Record<string, string>>(
    {}
  );
  const learnedAislesRef = useRef<Record<string, string>>({});

  const [ingredients, setIngredients] = useState<IngredientDraft[]>(
    initial?.ingredients && initial.ingredients.length > 0
      ? initial.ingredients.map((i) => ({
          name: i.name,
          quantity:
            i.quantity !== null && i.quantity !== undefined
              ? String(i.quantity)
              : "",
          unit: i.unit || "",
          aisle: i.aisle || "Pantry",
          notes: i.notes || "",
          aisleTouched: true,
        }))
      : [
          {
            name: "",
            quantity: "",
            unit: "cup",
            aisle: "Pantry",
            notes: "",
            aisleTouched: false,
          },
        ]
  );

  useEffect(() => {
    fetchLearnedAisles()
      .then((map) => {
        setLearnedAisles(map);
        learnedAislesRef.current = map;
      })
      .catch(() => {});
  }, []);

  const [instructions, setInstructions] = useState<string[]>(
    initial?.instructions && initial.instructions.length > 0
      ? initial.instructions
      : [""]
  );

  const [pasteBoxOpen, setPasteBoxOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyImportedRecipe = useCallback(
    (r: ImportedRecipeData, sourceLabel: string) => {
      setTitle(r.title);
      if (r.description) setDescription(r.description);
      if (r.meal_type) setMealType(r.meal_type);
      if (r.protein) setProtein(r.protein);
      setPrepMinutes(String(r.prep_minutes ?? 10));
      setCookMinutes(String(r.cook_minutes ?? 20));
      setServings(String(r.servings ?? 4));
      if (r.tags && r.tags.length > 0) setTagsText(r.tags.join(", "));
      if (r.image_url) setImageUrl(r.image_url);
      if (r.source_url) setSourceUrl(r.source_url);

      if (r.ingredients && r.ingredients.length > 0) {
        setIngredients(
          r.ingredients.map((ing) => ({
            name: ing.name,
            quantity:
              ing.quantity !== null && ing.quantity !== undefined
                ? String(ing.quantity)
                : "",
            unit: ing.unit || "",
            aisle: guessAisle(ing.name, learnedAislesRef.current),
            notes: ing.notes || "",
            aisleTouched: false,
          }))
        );
      }

      if (r.instructions && r.instructions.length > 0) {
        setInstructions(r.instructions);
      }

      setImportSuccess(
        `Imported from ${sourceLabel} (${r.ingredients.length} ingredients, ${r.instructions.length} steps). Review below and tap Save Recipe.`
      );
    },
    []
  );

  const runLinkImport = useCallback(
    async (targetUrl: string) => {
      const trimmed = targetUrl.trim();
      if (!trimmed) {
        setImportError("Paste a recipe link to import.");
        return;
      }

      setImporting(true);
      setImportError(null);
      setImportSuccess(null);

      try {
        const res = await fetch("/api/import-recipe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: trimmed }),
        });

        const payload = (await res.json().catch(() => ({}))) as {
          recipe?: ImportedRecipeData;
          error?: string;
        };

        if (!res.ok || !payload.recipe) {
          setImportError(
            payload.error || "Could not import a recipe from that link."
          );
          return;
        }

        let host = "link";
        try {
          host = new URL(payload.recipe.source_url).hostname.replace(
            /^www\./i,
            ""
          );
        } catch {
          // ignore
        }
        applyImportedRecipe(payload.recipe, host);
      } catch {
        setImportError(
          "Network error while importing. Try the Paste Recipe tab instead."
        );
      } finally {
        setImporting(false);
      }
    },
    [applyImportedRecipe]
  );

  const handleSmartPaste = () => {
    setImportError(null);
    setImportSuccess(null);
    if (!smartPasteText.trim()) {
      setImportError("Paste a copied recipe first.");
      return;
    }
    const parsed = parseRecipeFromText(smartPasteText, importUrl.trim());
    if (!parsed) {
      setImportError(
        "Couldn't spot ingredients or steps in that text. Include the Ingredients and Instructions lines and try again."
      );
      return;
    }
    applyImportedRecipe(parsed, "pasted recipe");
    setSmartPasteText("");
  };

  useEffect(() => {
    if (!initial && initialImportUrl && !autoImportedRef.current) {
      autoImportedRef.current = true;
      void runLinkImport(initialImportUrl);
    }
  }, [initial, initialImportUrl, runLinkImport]);

  function addIngredientRow() {
    setIngredients((prev) => [
      ...prev,
      {
        name: "",
        quantity: "",
        unit: "",
        aisle: "Pantry",
        notes: "",
        aisleTouched: false,
      },
    ]);
  }

  function updateIngredient(index: number, patch: Partial<IngredientDraft>) {
    setIngredients((prev) =>
      prev.map((row, i) => (i === index ? { ...row, ...patch } : row))
    );
  }

  function removeIngredient(index: number) {
    setIngredients((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== index) : prev
    );
  }

  function addStep() {
    setInstructions((prev) => [...prev, ""]);
  }

  function updateStep(index: number, value: string) {
    setInstructions((prev) => prev.map((s, i) => (i === index ? value : s)));
  }

  function moveStep(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= instructions.length) return;
    setInstructions((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function removeStep(index: number) {
    setInstructions((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== index) : prev
    );
  }

  function handleImportPastedSteps() {
    const lines = pasteText
      .split(/\r?\n/)
      .map((l) => l.replace(/^\s*(\d+[\.\)]\s*|-|\*)\s*/, "").trim())
      .filter(Boolean);
    if (lines.length > 0) {
      setInstructions(lines);
    }
    setPasteText("");
    setPasteBoxOpen(false);
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please give your recipe a title.");
      return;
    }

    const cleanedIngredients = ingredients
      .filter((i) => i.name.trim())
      .map((i) => {
        const parsedQty = parseFlexibleQuantity(i.quantity);
        return {
          name: i.name.trim(),
          quantity: parsedQty,
          unit: i.unit.trim(),
          aisle: i.aisle || "Pantry",
          notes: i.notes.trim() || null,
        };
      });

    const cleanedSteps = instructions.map((s) => s.trim()).filter(Boolean);

    const parsedTags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    setSaving(true);
    setError(null);
    try {
      if (createdBy.trim()) {
        try {
          window.localStorage.setItem(LAST_AUTHOR_KEY, createdBy.trim());
        } catch {
          // ignore
        }
      }
      rememberItemAisles(
        cleanedIngredients.map((i) => ({ name: i.name, aisle: i.aisle }))
      ).catch(() => {});
      await onSubmit({
        title: title.trim(),
        description: description.trim() || null,
        meal_type: mealType,
        protein,
        prep_minutes: Math.max(0, Number(prepMinutes) || 0),
        cook_minutes: Math.max(0, Number(cookMinutes) || 0),
        servings: Math.max(1, Number(servings) || 4),
        instructions: cleanedSteps,
        tags: parsedTags,
        image_url: normalizeOptionalUrl(imageUrl),
        source_url: normalizeOptionalUrl(sourceUrl),
        created_by: createdBy.trim() || null,
        ingredients: cleanedIngredients,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save recipe.");
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Quick Import Card (outside <form> so it never blocks Save) */}
      {!initial && (
        <section className="bg-terracotta-50/70 rounded-3xl border border-terracotta-200/80 p-4 space-y-3 shadow-sm">
          {/* Segmented toggle */}
          <div className="grid grid-cols-2 gap-1.5 bg-white/80 p-1 rounded-2xl border border-terracotta-200/60">
            <button
              type="button"
              onClick={() => {
                setImportTab("link");
                setImportError(null);
              }}
              className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                importTab === "link"
                  ? "bg-terracotta-500 text-white shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              From Link
            </button>
            <button
              type="button"
              onClick={() => {
                setImportTab("paste");
                setImportError(null);
              }}
              className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                importTab === "paste"
                  ? "bg-terracotta-500 text-white shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Paste Recipe
            </button>
          </div>

          {importTab === "link" ? (
            <div className="space-y-2">
              <p className="text-xs text-stone-600">
                Paste a recipe URL and Simmer will try to auto-fill the
                ingredients, aisles, and steps.
              </p>
              <div className="flex gap-2">
                <input
                  type="url"
                  inputMode="url"
                  value={importUrl}
                  onChange={(e) => setImportUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void runLinkImport(importUrl);
                    }
                  }}
                  placeholder="https://..."
                  className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-terracotta-500"
                />
                <button
                  type="button"
                  disabled={importing || !importUrl.trim()}
                  onClick={() => void runLinkImport(importUrl)}
                  className="min-h-[44px] px-4 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 disabled:opacity-50 text-white text-sm font-semibold flex items-center gap-1.5 shrink-0 transition"
                >
                  {importing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Importing</span>
                    </>
                  ) : (
                    <span>Import</span>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-stone-600">
                Works on <strong>every site</strong> (even paywalls &amp;
                social posts): copy the recipe card or text, paste it below, and
                tap Auto-Fill.
              </p>
              <textarea
                rows={5}
                value={smartPasteText}
                onChange={(e) => setSmartPasteText(e.target.value)}
                placeholder={
                  "Garlic Butter Chicken\nPrep Time: 10 mins | Cook Time: 20 mins | Servings: 4\n\nIngredients\n1.5 lb chicken breast\n2 tbsp butter\n3 cloves garlic, minced\n\nInstructions\n1. Season chicken...\n2. Sear in butter..."
                }
                className="w-full p-3 rounded-xl border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-terracotta-500"
              />
              <button
                type="button"
                disabled={!smartPasteText.trim()}
                onClick={handleSmartPaste}
                className="w-full min-h-[44px] rounded-xl bg-terracotta-500 hover:bg-terracotta-600 disabled:opacity-50 text-white text-sm font-semibold transition"
              >
                Auto-Fill Recipe Form
              </button>
            </div>
          )}

          {importError && (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5 space-y-2">
              <p>{importError}</p>
              {importTab === "link" && (
                <button
                  type="button"
                  onClick={() => {
                    setImportTab("paste");
                    setImportError(null);
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-terracotta-700 underline"
                >
                  Switch to Paste Recipe →
                </button>
              )}
            </div>
          )}

          {importSuccess && (
            <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 flex items-start gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{importSuccess}</span>
            </p>
          )}
        </section>
      )}

      <form onSubmit={handleFormSubmit} noValidate className="space-y-6">
      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3">
          {error}
        </div>
      )}

      {/* Basic Details */}
      <section className="bg-white rounded-3xl border border-stone-200/80 p-4 space-y-4 shadow-sm">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
          Basics
        </h2>
        <div>
          <label className="block text-xs font-medium text-stone-600 mb-1">
            Recipe Title *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Garlic Butter Chicken Skillet"
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-300 text-base focus:outline-none focus:ring-2 focus:ring-terracotta-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-stone-600 mb-1">
            Short Description
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Quick note about the dish..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-terracotta-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Meal Type
            </label>
            <select
              value={mealType}
              onChange={(e) => setMealType(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-stone-300 bg-white text-sm"
            >
              {MEAL_TYPES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Main Protein
            </label>
            <select
              value={protein}
              onChange={(e) => setProtein(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-stone-300 bg-white text-sm"
            >
              {PROTEINS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Prep (min)
            </label>
            <input
              type="number"
              min={0}
              inputMode="numeric"
              value={prepMinutes}
              onChange={(e) => setPrepMinutes(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Cook (min)
            </label>
            <input
              type="number"
              min={0}
              inputMode="numeric"
              value={cookMinutes}
              onChange={(e) => setCookMinutes(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Servings
            </label>
            <input
              type="number"
              min={1}
              inputMode="numeric"
              value={servings}
              onChange={(e) => setServings(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-stone-300 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-stone-600 mb-1">
            Created by (optional)
          </label>
          <input
            type="text"
            value={createdBy}
            onChange={(e) => setCreatedBy(e.target.value)}
            placeholder="e.g., Abby, Matthew Y."
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-terracotta-500"
          />
          <p className="text-[11px] text-stone-400 mt-1">
            Remembers your name on this device for future recipes.
          </p>
        </div>

        <div>
          <label className="block text-xs font-medium text-stone-600 mb-1">
            Tags (comma-separated)
          </label>
          <input
            type="text"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="Quick, One-Pan, Grill, Healthy"
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-300 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Photo URL (optional)
            </label>
            <input
              type="text"
              inputMode="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://..."
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Source Link (optional)
            </label>
            <input
              type="text"
              inputMode="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://..."
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-300 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Ingredients */}
      <section className="bg-white rounded-3xl border border-stone-200/80 p-4 space-y-3 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
            Ingredients
          </h2>
          <span className="text-xs text-stone-400">Used for grocery list</span>
        </div>

        <div className="space-y-3">
          {ingredients.map((ing, idx) => (
            <div
              key={idx}
              className="p-3 rounded-2xl bg-stone-50 border border-stone-200/70 space-y-2"
            >
              <div className="flex gap-2">
                <input
                  type="text"
                  value={ing.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateIngredient(
                      idx,
                      ing.aisleTouched
                        ? { name: val }
                        : { name: val, aisle: guessAisle(val, learnedAisles) }
                    );
                  }}
                  placeholder="Ingredient (e.g., Chicken breast)"
                  className="flex-1 min-h-[42px] px-3 rounded-xl border border-stone-300 bg-white text-sm"
                />
                <button
                  type="button"
                  onClick={() => removeIngredient(idx)}
                  aria-label="Remove ingredient"
                  className="min-w-[42px] min-h-[42px] flex items-center justify-center rounded-xl text-stone-400 hover:text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  inputMode="decimal"
                  value={ing.quantity}
                  onChange={(e) =>
                    updateIngredient(idx, { quantity: e.target.value })
                  }
                  placeholder="Qty"
                  className="min-h-[40px] px-2.5 rounded-xl border border-stone-300 bg-white text-sm"
                />
                <select
                  value={ing.unit}
                  onChange={(e) =>
                    updateIngredient(idx, { unit: e.target.value })
                  }
                  className="min-h-[40px] px-2 rounded-xl border border-stone-300 bg-white text-sm"
                >
                  {COMMON_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u || "unit"}
                    </option>
                  ))}
                </select>
                <select
                  value={ing.aisle}
                  onChange={(e) =>
                    updateIngredient(idx, {
                      aisle: e.target.value,
                      aisleTouched: true,
                    })
                  }
                  className="min-h-[40px] px-2 rounded-xl border border-stone-300 bg-white text-sm"
                >
                  {AISLES.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={ing.notes}
                onChange={(e) =>
                  updateIngredient(idx, { notes: e.target.value })
                }
                placeholder="Prep note (optional: diced, boneless, etc.)"
                className="w-full min-h-[38px] px-3 rounded-xl border border-stone-200 bg-white text-xs text-stone-600"
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={addIngredientRow}
          className="w-full min-h-[44px] rounded-2xl border border-dashed border-stone-300 text-stone-600 hover:border-terracotta-500 hover:text-terracotta-600 text-sm font-medium flex items-center justify-center gap-1.5 transition"
        >
          <Plus className="w-4 h-4" />
          Add Ingredient
        </button>
      </section>

      {/* Instructions */}
      <section className="bg-white rounded-3xl border border-stone-200/80 p-4 space-y-3 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
            Instructions
          </h2>
          <button
            type="button"
            onClick={() => setPasteBoxOpen((v) => !v)}
            className="text-xs font-medium text-terracotta-600 flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-terracotta-50"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            Paste steps
          </button>
        </div>

        {pasteBoxOpen && (
          <div className="p-3 rounded-2xl bg-terracotta-50/60 border border-terracotta-100 space-y-2">
            <p className="text-xs text-stone-600">
              Paste instructions (one step per line) and we&apos;ll split them
              automatically:
            </p>
            <textarea
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={"1. Preheat oven to 400°F...\n2. Season chicken..."}
              className="w-full p-2.5 rounded-xl border border-stone-300 bg-white text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPasteBoxOpen(false)}
                className="px-3 py-1.5 text-xs font-medium text-stone-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleImportPastedSteps}
                className="px-3.5 py-1.5 text-xs font-medium rounded-xl bg-terracotta-500 text-white"
              >
                Split Into Steps
              </button>
            </div>
          </div>
        )}

        <div className="space-y-2.5">
          {instructions.map((step, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <span className="w-7 h-7 rounded-full bg-terracotta-50 text-terracotta-700 text-xs font-bold flex items-center justify-center shrink-0 mt-1.5">
                {idx + 1}
              </span>
              <textarea
                rows={2}
                value={step}
                onChange={(e) => updateStep(idx, e.target.value)}
                placeholder={`Step ${idx + 1}...`}
                className="flex-1 px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-terracotta-500"
              />
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => moveStep(idx, -1)}
                  disabled={idx === 0}
                  aria-label="Move step up"
                  className="p-1 text-stone-400 hover:text-stone-700 disabled:opacity-30"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveStep(idx, 1)}
                  disabled={idx === instructions.length - 1}
                  aria-label="Move step down"
                  className="p-1 text-stone-400 hover:text-stone-700 disabled:opacity-30"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => removeStep(idx)}
                  aria-label="Remove step"
                  className="p-1 text-stone-400 hover:text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={addStep}
          className="w-full min-h-[44px] rounded-2xl border border-dashed border-stone-300 text-stone-600 hover:border-terracotta-500 hover:text-terracotta-600 text-sm font-medium flex items-center justify-center gap-1.5 transition"
        >
          <Plus className="w-4 h-4" />
          Add Step
        </button>
      </section>

      {/* Error shown right above Save button so mobile users always see it */}
      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3">
          {error}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 min-h-[48px] rounded-2xl border border-stone-300 bg-white text-stone-700 font-medium text-sm"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="flex-[2] min-h-[48px] rounded-2xl bg-terracotta-500 hover:bg-terracotta-600 disabled:opacity-60 text-white font-semibold text-sm shadow-sm transition"
        >
          {saving ? "Saving..." : submitLabel}
        </button>
      </div>
      </form>
    </div>
  );
}
