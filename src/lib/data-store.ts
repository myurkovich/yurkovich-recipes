import { DEMO_GROCERY, DEMO_RECIPES, DEMO_SETTINGS } from "./demo-data";
import { normalizeName, normalizeUnit } from "./grocery-utils";
import { getActiveGroceryListCode } from "./personal-store";
import { getSupabaseClient, isSupabaseConfigured } from "./supabase";
import {
  CookLog,
  GroceryItem,
  HouseholdSettings,
  Recipe,
  RecipeIngredient,
} from "./types";

const LS_RECIPES = "hr_demo_recipes_v1";
const LS_GROCERY = "hr_demo_grocery_v1";
const LS_SETTINGS = "hr_demo_settings_v1";
const LS_AISLES = "hr_demo_aisles_v1";

function readLS<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLS<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export interface RecipeUpsertInput {
  title: string;
  description?: string | null;
  meal_type: string;
  protein: string;
  prep_minutes: number;
  cook_minutes: number;
  servings: number;
  instructions: string[];
  tags: string[];
  image_url?: string | null;
  source_url?: string | null;
  created_by?: string | null;
  rating_partner_a?: number | null;
  rating_partner_b?: number | null;
  is_favorite?: boolean;
  ingredients: Array<{
    name: string;
    quantity: number | null;
    unit: string;
    aisle: string;
    notes?: string | null;
  }>;
}

// ============================================================
// RECIPES
// ============================================================

export async function fetchRecipes(): Promise<Recipe[]> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return readLS<Recipe[]>(LS_RECIPES, DEMO_RECIPES);
  }

  const { data, error } = await supabase
    .from("recipes")
    .select(
      `
      *,
      ingredients:recipe_ingredients(*),
      cook_logs(*)
    `
    )
    .order("updated_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data || []).map((r) => ({
    ...r,
    instructions: Array.isArray(r.instructions) ? r.instructions : [],
    tags: Array.isArray(r.tags) ? r.tags : [],
    ingredients: Array.isArray(r.ingredients)
      ? [...r.ingredients].sort(
          (a: RecipeIngredient, b: RecipeIngredient) => a.sort_order - b.sort_order
        )
      : [],
    cook_logs: Array.isArray(r.cook_logs)
      ? [...r.cook_logs].sort(
          (a: CookLog, b: CookLog) =>
            new Date(b.cooked_at).getTime() - new Date(a.cooked_at).getTime()
        )
      : [],
  })) as Recipe[];
}

export async function fetchRecipeById(id: string): Promise<Recipe | null> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const all = readLS<Recipe[]>(LS_RECIPES, DEMO_RECIPES);
    return all.find((r) => r.id === id) || null;
  }

  const { data, error } = await supabase
    .from("recipes")
    .select(
      `
      *,
      ingredients:recipe_ingredients(*),
      cook_logs(*)
    `
    )
    .eq("id", id)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null;
    throw new Error(error.message);
  }

  return {
    ...data,
    instructions: Array.isArray(data.instructions) ? data.instructions : [],
    tags: Array.isArray(data.tags) ? data.tags : [],
    ingredients: Array.isArray(data.ingredients)
      ? [...data.ingredients].sort(
          (a: RecipeIngredient, b: RecipeIngredient) => a.sort_order - b.sort_order
        )
      : [],
    cook_logs: Array.isArray(data.cook_logs)
      ? [...data.cook_logs].sort(
          (a: CookLog, b: CookLog) =>
            new Date(b.cooked_at).getTime() - new Date(a.cooked_at).getTime()
        )
      : [],
  } as Recipe;
}

export async function createRecipe(input: RecipeUpsertInput): Promise<Recipe> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const all = readLS<Recipe[]>(LS_RECIPES, DEMO_RECIPES);
    const now = new Date().toISOString();
    const id = `local-${crypto.randomUUID()}`;
    const created: Recipe = {
      id,
      title: input.title,
      description: input.description || null,
      meal_type: input.meal_type,
      protein: input.protein,
      prep_minutes: input.prep_minutes,
      cook_minutes: input.cook_minutes,
      servings: input.servings,
      instructions: input.instructions,
      tags: input.tags,
      image_url: input.image_url || null,
      source_url: input.source_url || null,
      created_by: input.created_by || null,
      rating_partner_a: input.rating_partner_a ?? null,
      rating_partner_b: input.rating_partner_b ?? null,
      is_favorite: Boolean(input.is_favorite),
      created_at: now,
      updated_at: now,
      ingredients: input.ingredients.map((ing, idx) => ({
        id: `ing-${crypto.randomUUID()}`,
        recipe_id: id,
        name: ing.name,
        quantity: ing.quantity,
        unit: ing.unit,
        aisle: ing.aisle,
        notes: ing.notes || null,
        sort_order: idx,
      })),
      cook_logs: [],
    };
    writeLS(LS_RECIPES, [created, ...all]);
    return created;
  }

  const basePayload = {
    title: input.title,
    description: input.description || null,
    meal_type: input.meal_type,
    protein: input.protein,
    prep_minutes: input.prep_minutes,
    cook_minutes: input.cook_minutes,
    servings: input.servings,
    instructions: input.instructions,
    tags: input.tags,
    image_url: input.image_url || null,
    source_url: input.source_url || null,
    rating_partner_a: input.rating_partner_a ?? null,
    rating_partner_b: input.rating_partner_b ?? null,
    is_favorite: Boolean(input.is_favorite),
  };

  let { data: recipeRow, error: recipeErr } = await supabase
    .from("recipes")
    .insert({ ...basePayload, created_by: input.created_by || null })
    .select("*")
    .single();

  if (recipeErr && /created_by/i.test(recipeErr.message)) {
    const retry = await supabase
      .from("recipes")
      .insert(basePayload)
      .select("*")
      .single();
    recipeRow = retry.data;
    recipeErr = retry.error;
  }

  if (recipeErr || !recipeRow) {
    throw new Error(recipeErr?.message || "Failed to save recipe.");
  }

  if (input.ingredients.length > 0) {
    const rows = input.ingredients.map((ing, idx) => ({
      recipe_id: recipeRow.id,
      name: ing.name.trim(),
      quantity: ing.quantity,
      unit: ing.unit.trim(),
      aisle: ing.aisle || "Pantry",
      notes: ing.notes?.trim() || null,
      sort_order: idx,
    }));
    const { error: ingErr } = await supabase.from("recipe_ingredients").insert(rows);
    if (ingErr) throw new Error(ingErr.message);
  }

  const full = await fetchRecipeById(recipeRow.id);
  if (!full) throw new Error("Failed to load newly created recipe.");
  return full;
}

export async function updateRecipe(id: string, input: RecipeUpsertInput): Promise<Recipe> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const all = readLS<Recipe[]>(LS_RECIPES, DEMO_RECIPES);
    const updated = all.map((r) => {
      if (r.id !== id) return r;
      return {
        ...r,
        title: input.title,
        description: input.description || null,
        meal_type: input.meal_type,
        protein: input.protein,
        prep_minutes: input.prep_minutes,
        cook_minutes: input.cook_minutes,
        servings: input.servings,
        instructions: input.instructions,
        tags: input.tags,
        image_url: input.image_url || null,
        source_url: input.source_url || null,
        created_by: input.created_by || null,
        rating_partner_a: input.rating_partner_a ?? r.rating_partner_a,
        rating_partner_b: input.rating_partner_b ?? r.rating_partner_b,
        is_favorite: input.is_favorite ?? r.is_favorite,
        updated_at: new Date().toISOString(),
        ingredients: input.ingredients.map((ing, idx) => ({
          id: `ing-${crypto.randomUUID()}`,
          recipe_id: id,
          name: ing.name,
          quantity: ing.quantity,
          unit: ing.unit,
          aisle: ing.aisle,
          notes: ing.notes || null,
          sort_order: idx,
        })),
      };
    });
    writeLS(LS_RECIPES, updated);
    const found = updated.find((r) => r.id === id);
    if (!found) throw new Error("Recipe not found");
    return found;
  }

  const { error: recipeErr } = await supabase
    .from("recipes")
    .update({
      title: input.title,
      description: input.description || null,
      meal_type: input.meal_type,
      protein: input.protein,
      prep_minutes: input.prep_minutes,
      cook_minutes: input.cook_minutes,
      servings: input.servings,
      instructions: input.instructions,
      tags: input.tags,
      image_url: input.image_url || null,
      source_url: input.source_url || null,
      created_by: input.created_by || null,
    })
    .eq("id", id);

  if (recipeErr) throw new Error(recipeErr.message);

  const { error: delErr } = await supabase
    .from("recipe_ingredients")
    .delete()
    .eq("recipe_id", id);
  if (delErr) throw new Error(delErr.message);

  if (input.ingredients.length > 0) {
    const rows = input.ingredients.map((ing, idx) => ({
      recipe_id: id,
      name: ing.name.trim(),
      quantity: ing.quantity,
      unit: ing.unit.trim(),
      aisle: ing.aisle || "Pantry",
      notes: ing.notes?.trim() || null,
      sort_order: idx,
    }));
    const { error: ingErr } = await supabase.from("recipe_ingredients").insert(rows);
    if (ingErr) throw new Error(ingErr.message);
  }

  const full = await fetchRecipeById(id);
  if (!full) throw new Error("Failed to reload updated recipe.");
  return full;
}

export async function deleteRecipe(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const all = readLS<Recipe[]>(LS_RECIPES, DEMO_RECIPES);
    writeLS(
      LS_RECIPES,
      all.filter((r) => r.id !== id)
    );
    return;
  }
  const { error } = await supabase.from("recipes").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function updateRecipeRatings(
  id: string,
  patch: {
    rating_partner_a?: number | null;
    rating_partner_b?: number | null;
    is_favorite?: boolean;
  }
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const all = readLS<Recipe[]>(LS_RECIPES, DEMO_RECIPES);
    writeLS(
      LS_RECIPES,
      all.map((r) => (r.id === id ? { ...r, ...patch } : r))
    );
    return;
  }
  const { error } = await supabase.from("recipes").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
}

// ============================================================
// COOK LOGS
// ============================================================

export async function logRecipeCooked(recipeId: string, notes?: string): Promise<CookLog> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const all = readLS<Recipe[]>(LS_RECIPES, DEMO_RECIPES);
    const newLog: CookLog = {
      id: `log-${crypto.randomUUID()}`,
      recipe_id: recipeId,
      cooked_at: new Date().toISOString(),
      notes: notes?.trim() || null,
    };
    writeLS(
      LS_RECIPES,
      all.map((r) =>
        r.id === recipeId ? { ...r, cook_logs: [newLog, ...(r.cook_logs || [])] } : r
      )
    );
    return newLog;
  }

  const { data, error } = await supabase
    .from("cook_logs")
    .insert({ recipe_id: recipeId, notes: notes?.trim() || null })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as CookLog;
}

export async function deleteCookLog(logId: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const all = readLS<Recipe[]>(LS_RECIPES, DEMO_RECIPES);
    writeLS(
      LS_RECIPES,
      all.map((r) => ({
        ...r,
        cook_logs: (r.cook_logs || []).filter((l) => l.id !== logId),
      }))
    );
    return;
  }
  const { error } = await supabase.from("cook_logs").delete().eq("id", logId);
  if (error) throw new Error(error.message);
}

// ============================================================
// GROCERY LIST (WITH SMART MERGING)
// ============================================================

export async function fetchGroceryItems(): Promise<GroceryItem[]> {
  const listCode = getActiveGroceryListCode();
  const supabase = getSupabaseClient();
  if (!supabase) {
    return readLS<GroceryItem[]>(`${LS_GROCERY}_${listCode}`, DEMO_GROCERY);
  }
  const { data, error } = await supabase
    .from("grocery_items")
    .select("*")
    .eq("list_code", listCode)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data || []).map((item) => ({
    ...item,
    source_recipes: Array.isArray(item.source_recipes) ? item.source_recipes : [],
  })) as GroceryItem[];
}

export async function addOrMergeGroceryItems(
  incoming: Array<{
    name: string;
    quantity: number | null;
    unit: string;
    aisle: string;
    source_recipe?: string;
  }>
): Promise<GroceryItem[]> {
  const listCode = getActiveGroceryListCode();
  const existing = await fetchGroceryItems();
  const supabase = getSupabaseClient();

  // Group incoming items first so duplicates inside the batch also combine
  const working = [...existing];
  const toUpdate: GroceryItem[] = [];
  const toInsert: Array<{
    list_code: string;
    name: string;
    quantity: number | null;
    unit: string;
    aisle: string;
    checked: boolean;
    source_recipes: string[];
  }> = [];

  for (const item of incoming) {
    const cleanName = item.name.trim();
    if (!cleanName) continue;
    const normName = normalizeName(cleanName);
    const normUnit = normalizeUnit(item.unit);

    // Try to match an existing UNCHECKED item with the same name & compatible unit
    const matchIdx = working.findIndex(
      (w) =>
        !w.checked &&
        normalizeName(w.name) === normName &&
        normalizeUnit(w.unit) === normUnit
    );

    if (matchIdx !== -1) {
      const target = working[matchIdx];
      const nextQty =
        target.quantity !== null && item.quantity !== null
          ? Number((Number(target.quantity) + Number(item.quantity)).toFixed(2))
          : item.quantity ?? target.quantity;
      const nextSources =
        item.source_recipe && !target.source_recipes.includes(item.source_recipe)
          ? [...target.source_recipes, item.source_recipe]
          : target.source_recipes;

      const merged: GroceryItem = {
        ...target,
        quantity: nextQty,
        source_recipes: nextSources,
      };
      working[matchIdx] = merged;
      if (!merged.id.startsWith("pending-")) {
        const idxUpd = toUpdate.findIndex((u) => u.id === merged.id);
        if (idxUpd >= 0) toUpdate[idxUpd] = merged;
        else toUpdate.push(merged);
      } else {
        const idxIns = toInsert.findIndex(
          (i) =>
            normalizeName(i.name) === normName && normalizeUnit(i.unit) === normUnit
        );
        if (idxIns >= 0) {
          toInsert[idxIns].quantity = nextQty;
          toInsert[idxIns].source_recipes = nextSources;
        }
      }
    } else {
      const newEntry = {
        list_code: listCode,
        name: cleanName,
        quantity: item.quantity,
        unit: normUnit,
        aisle: item.aisle || "Pantry",
        checked: false,
        source_recipes: item.source_recipe ? [item.source_recipe] : [],
      };
      toInsert.push(newEntry);
      working.push({
        ...newEntry,
        id: `pending-${crypto.randomUUID()}`,
        created_at: new Date().toISOString(),
      });
    }
  }

  if (!supabase) {
    const finalLocal = working.map((item) =>
      item.id.startsWith("pending-")
        ? { ...item, id: `local-g-${crypto.randomUUID()}` }
        : item
    );
    writeLS(`${LS_GROCERY}_${listCode}`, finalLocal);
    return finalLocal;
  }

  for (const upd of toUpdate) {
    const { error } = await supabase
      .from("grocery_items")
      .update({
        quantity: upd.quantity,
        source_recipes: upd.source_recipes,
      })
      .eq("id", upd.id);
    if (error) throw new Error(error.message);
  }

  if (toInsert.length > 0) {
    const { error } = await supabase.from("grocery_items").insert(toInsert);
    if (error) throw new Error(error.message);
  }

  return fetchGroceryItems();
}

export async function addRecipeToGroceryList(
  recipe: Recipe,
  multiplier = 1
): Promise<GroceryItem[]> {
  const ingredients = recipe.ingredients || [];
  return addOrMergeGroceryItems(
    ingredients.map((ing) => ({
      name: ing.name,
      quantity:
        ing.quantity !== null && ing.quantity !== undefined
          ? Number((Number(ing.quantity) * multiplier).toFixed(2))
          : null,
      unit: ing.unit,
      aisle: ing.aisle || "Pantry",
      source_recipe: recipe.title,
    }))
  );
}

export async function toggleGroceryItem(id: string, checked: boolean): Promise<void> {
  const listCode = getActiveGroceryListCode();
  const supabase = getSupabaseClient();
  if (!supabase) {
    const all = readLS<GroceryItem[]>(`${LS_GROCERY}_${listCode}`, DEMO_GROCERY);
    writeLS(
      `${LS_GROCERY}_${listCode}`,
      all.map((g) => (g.id === id ? { ...g, checked } : g))
    );
    return;
  }
  const { error } = await supabase
    .from("grocery_items")
    .update({ checked })
    .eq("id", id)
    .eq("list_code", listCode);
  if (error) throw new Error(error.message);
}

export async function deleteGroceryItem(id: string): Promise<void> {
  const listCode = getActiveGroceryListCode();
  const supabase = getSupabaseClient();
  if (!supabase) {
    const all = readLS<GroceryItem[]>(`${LS_GROCERY}_${listCode}`, DEMO_GROCERY);
    writeLS(
      `${LS_GROCERY}_${listCode}`,
      all.filter((g) => g.id !== id)
    );
    return;
  }
  const { error } = await supabase
    .from("grocery_items")
    .delete()
    .eq("id", id)
    .eq("list_code", listCode);
  if (error) throw new Error(error.message);
}

export async function clearCheckedGroceryItems(): Promise<void> {
  const listCode = getActiveGroceryListCode();
  const supabase = getSupabaseClient();
  if (!supabase) {
    const all = readLS<GroceryItem[]>(`${LS_GROCERY}_${listCode}`, DEMO_GROCERY);
    writeLS(
      `${LS_GROCERY}_${listCode}`,
      all.filter((g) => !g.checked)
    );
    return;
  }
  const { error } = await supabase
    .from("grocery_items")
    .delete()
    .eq("list_code", listCode)
    .eq("checked", true);
  if (error) throw new Error(error.message);
}

export async function clearAllGroceryItems(): Promise<void> {
  const listCode = getActiveGroceryListCode();
  const supabase = getSupabaseClient();
  if (!supabase) {
    writeLS(`${LS_GROCERY}_${listCode}`, []);
    return;
  }
  const { error } = await supabase
    .from("grocery_items")
    .delete()
    .eq("list_code", listCode);
  if (error) throw new Error(error.message);
}

// ============================================================
// HOUSEHOLD SETTINGS
// ============================================================

export async function fetchHouseholdSettings(): Promise<HouseholdSettings> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return readLS<HouseholdSettings>(LS_SETTINGS, DEMO_SETTINGS);
  }
  const { data, error } = await supabase
    .from("household_settings")
    .select("*")
    .eq("id", 1)
    .single();
  if (error || !data) {
    return DEMO_SETTINGS;
  }
  return data as HouseholdSettings;
}

export async function updateHouseholdSettings(
  patch: Pick<HouseholdSettings, "household_name" | "partner_a_name" | "partner_b_name">
): Promise<HouseholdSettings> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const next: HouseholdSettings = { id: 1, ...patch };
    writeLS(LS_SETTINGS, next);
    return next;
  }
  const { data, error } = await supabase
    .from("household_settings")
    .upsert({ id: 1, ...patch, updated_at: new Date().toISOString() })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as HouseholdSettings;
}

// ============================================================
// SHARED LEARNED ITEM -> AISLE MEMORY
// ============================================================

export async function fetchLearnedAisles(): Promise<Record<string, string>> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return readLS<Record<string, string>>(LS_AISLES, {});
  }
  const { data, error } = await supabase
    .from("item_aisles")
    .select("normalized_name, aisle");
  if (error || !data) {
    // Gracefully fall back if user hasn't run the migration SQL yet
    return {};
  }
  const map: Record<string, string> = {};
  for (const row of data) {
    if (row.normalized_name && row.aisle) {
      map[row.normalized_name] = row.aisle;
    }
  }
  return map;
}

export async function rememberItemAisles(
  entries: Array<{ name: string; aisle: string }>
): Promise<void> {
  const deduped = new Map<string, string>();
  for (const e of entries) {
    const norm = normalizeName(e.name);
    if (norm && e.aisle) {
      deduped.set(norm, e.aisle);
    }
  }
  if (deduped.size === 0) return;

  const supabase = getSupabaseClient();
  if (!supabase) {
    const current = readLS<Record<string, string>>(LS_AISLES, {});
    for (const [k, v] of deduped.entries()) current[k] = v;
    writeLS(LS_AISLES, current);
    return;
  }

  const rows = Array.from(deduped.entries()).map(([normalized_name, aisle]) => ({
    normalized_name,
    aisle,
    updated_at: new Date().toISOString(),
  }));

  // Best-effort upsert so missing table never blocks saving a recipe/grocery item
  await supabase
    .from("item_aisles")
    .upsert(rows, { onConflict: "normalized_name" });
}

export { isSupabaseConfigured };
