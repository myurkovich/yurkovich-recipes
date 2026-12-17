export const KITCHEN_NAME = "Yurkmann Kitchen";

export const MEAL_TYPES = [
  "Dinner",
  "Breakfast",
  "Lunch",
  "Side",
  "Snack",
  "Dessert",
] as const;

export type MealType = (typeof MEAL_TYPES)[number];

export const PROTEINS = [
  "Chicken",
  "Beef",
  "Pork",
  "Seafood",
  "Vegetarian",
  "Other",
] as const;

export type ProteinType = (typeof PROTEINS)[number];

export const AISLES = [
  "Produce",
  "Meat & Seafood",
  "Dairy & Eggs",
  "Bakery",
  "Pantry",
  "Frozen",
  "Spices & Condiments",
  "Household",
] as const;

export type AisleType = (typeof AISLES)[number];

export const COMMON_UNITS = [
  "",
  "cup",
  "tbsp",
  "tsp",
  "lb",
  "oz",
  "whole",
  "clove",
  "can",
  "packet",
  "slice",
  "bunch",
  "bag",
  "box",
  "jar",
  "pinch",
] as const;

export interface RecipeIngredient {
  id: string;
  recipe_id?: string;
  name: string;
  quantity: number | null;
  unit: string;
  aisle: AisleType | string;
  notes?: string | null;
  sort_order: number;
}

export interface CookLog {
  id: string;
  recipe_id: string;
  cooked_at: string;
  notes?: string | null;
}

export interface Recipe {
  id: string;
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
  rating_partner_a: number | null;
  rating_partner_b: number | null;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
  ingredients?: RecipeIngredient[];
  cook_logs?: CookLog[];
}

export interface GroceryItem {
  id: string;
  name: string;
  quantity: number | null;
  unit: string;
  aisle: string;
  checked: boolean;
  source_recipes: string[];
  created_at: string;
}

export interface HouseholdSettings {
  id: number;
  household_name: string;
  partner_a_name: string;
  partner_b_name: string;
}

/**
 * Returns the single shared household rating for a recipe.
 * Uses the existing rating columns in Supabase for backwards compatibility.
 */
export function getAverageRating(
  recipe: Pick<Recipe, "rating_partner_a" | "rating_partner_b">
): number | null {
  const ratings = [recipe.rating_partner_a, recipe.rating_partner_b].filter(
    (r): r is number => typeof r === "number" && r >= 1 && r <= 5
  );
  if (ratings.length === 0) return null;
  const sum = ratings.reduce((acc, n) => acc + n, 0);
  return Math.round((sum / ratings.length) * 10) / 10;
}

export function getTotalMinutes(
  recipe: Pick<Recipe, "prep_minutes" | "cook_minutes">
): number {
  return (recipe.prep_minutes || 0) + (recipe.cook_minutes || 0);
}
