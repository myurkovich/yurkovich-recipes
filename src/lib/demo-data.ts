import { GroceryItem, HouseholdSettings, Recipe } from "./types";

const now = Date.now();
const daysAgo = (d: number) => new Date(now - d * 86400000).toISOString();

export const DEMO_SETTINGS: HouseholdSettings = {
  id: 1,
  household_name: "Our Kitchen",
  partner_a_name: "Husband",
  partner_b_name: "Wife",
};

export const DEMO_RECIPES: Recipe[] = [
  {
    id: "demo-1",
    title: "Garlic Butter Chicken Skillet",
    description:
      "Juicy seared chicken breasts finished in a quick garlic herb pan sauce.",
    meal_type: "Dinner",
    protein: "Chicken",
    prep_minutes: 10,
    cook_minutes: 20,
    servings: 4,
    instructions: [
      "Pat chicken breasts dry and season both sides with salt, pepper, and Italian seasoning.",
      "Heat olive oil in a large skillet over medium-high heat. Sear chicken 5-6 minutes per side until golden and 165°F internal.",
      "Transfer chicken to a plate. Lower heat to medium and melt butter in the same skillet.",
      "Sauté minced garlic for 30 seconds until fragrant, then pour in chicken broth and scrape up browned bits.",
      "Simmer 2-3 minutes until slightly reduced, stir in lemon juice, and return chicken to coat before serving.",
    ],
    tags: ["Quick", "One-Pan", "High-Protein"],
    rating_partner_a: 5,
    rating_partner_b: 5,
    is_favorite: true,
    created_at: daysAgo(30),
    updated_at: daysAgo(3),
    ingredients: [
      { id: "di-1", recipe_id: "demo-1", name: "Chicken breast", quantity: 1.5, unit: "lb", aisle: "Meat & Seafood", notes: "boneless, skinless", sort_order: 0 },
      { id: "di-2", recipe_id: "demo-1", name: "Garlic", quantity: 4, unit: "clove", aisle: "Produce", notes: "minced", sort_order: 1 },
      { id: "di-3", recipe_id: "demo-1", name: "Butter", quantity: 3, unit: "tbsp", aisle: "Dairy & Eggs", notes: "unsalted", sort_order: 2 },
      { id: "di-4", recipe_id: "demo-1", name: "Chicken broth", quantity: 0.5, unit: "cup", aisle: "Pantry", notes: "", sort_order: 3 },
      { id: "di-5", recipe_id: "demo-1", name: "Lemon", quantity: 1, unit: "whole", aisle: "Produce", notes: "juiced", sort_order: 4 },
      { id: "di-6", recipe_id: "demo-1", name: "Olive oil", quantity: 1, unit: "tbsp", aisle: "Pantry", notes: "", sort_order: 5 },
    ],
    cook_logs: [
      { id: "dl-1", recipe_id: "demo-1", cooked_at: daysAgo(3), notes: "Paired with roasted potatoes" },
      { id: "dl-2", recipe_id: "demo-1", cooked_at: daysAgo(18), notes: "Great weeknight dinner" },
    ],
  },
  {
    id: "demo-2",
    title: "Weeknight Beef Tacos",
    description:
      "Classic seasoned ground beef tacos with crisp toppings in 20 minutes.",
    meal_type: "Dinner",
    protein: "Beef",
    prep_minutes: 10,
    cook_minutes: 15,
    servings: 4,
    instructions: [
      "Brown ground beef in a skillet over medium-high heat, breaking it up as it cooks. Drain excess fat.",
      "Stir in taco seasoning and 1/2 cup water; simmer 5 minutes until thickened.",
      "Warm tortillas in a dry skillet or wrapped in a damp paper towel in the microwave.",
      "Assemble tacos with beef, shredded cheddar, diced tomatoes, lettuce, and salsa.",
    ],
    tags: ["Quick", "Mexican"],
    rating_partner_a: 5,
    rating_partner_b: 4,
    is_favorite: true,
    created_at: daysAgo(25),
    updated_at: daysAgo(6),
    ingredients: [
      { id: "di-7", recipe_id: "demo-2", name: "Ground beef", quantity: 1, unit: "lb", aisle: "Meat & Seafood", notes: "85/15", sort_order: 0 },
      { id: "di-8", recipe_id: "demo-2", name: "Flour tortillas", quantity: 8, unit: "whole", aisle: "Bakery", notes: "taco size", sort_order: 1 },
      { id: "di-9", recipe_id: "demo-2", name: "Shredded cheddar cheese", quantity: 1, unit: "cup", aisle: "Dairy & Eggs", notes: "", sort_order: 2 },
      { id: "di-10", recipe_id: "demo-2", name: "Taco seasoning", quantity: 1, unit: "packet", aisle: "Spices & Condiments", notes: "", sort_order: 3 },
      { id: "di-11", recipe_id: "demo-2", name: "Roma tomatoes", quantity: 2, unit: "whole", aisle: "Produce", notes: "diced", sort_order: 4 },
      { id: "di-12", recipe_id: "demo-2", name: "Shredded lettuce", quantity: 2, unit: "cup", aisle: "Produce", notes: "", sort_order: 5 },
    ],
    cook_logs: [
      { id: "dl-3", recipe_id: "demo-2", cooked_at: daysAgo(6), notes: "Taco Tuesday" },
    ],
  },
  {
    id: "demo-3",
    title: "Sheet Pan Honey Garlic Salmon",
    description:
      "Flaky roasted salmon and tender broccoli glazed in sweet-savory honey garlic sauce.",
    meal_type: "Dinner",
    protein: "Seafood",
    prep_minutes: 10,
    cook_minutes: 18,
    servings: 2,
    instructions: [
      "Preheat oven to 400°F and line a sheet pan with parchment paper.",
      "Toss broccoli florets with olive oil, salt, and pepper on one side of the pan.",
      "Whisk together honey, soy sauce, minced garlic, and a squeeze of lemon.",
      "Place salmon fillets on the pan, brush generously with glaze, and bake 14-16 minutes until salmon flakes easily.",
    ],
    tags: ["Healthy", "Sheet-Pan", "Quick"],
    rating_partner_a: 4,
    rating_partner_b: 5,
    is_favorite: true,
    created_at: daysAgo(40),
    updated_at: daysAgo(25),
    ingredients: [
      { id: "di-13", recipe_id: "demo-3", name: "Salmon fillets", quantity: 1, unit: "lb", aisle: "Meat & Seafood", notes: "2 fillets", sort_order: 0 },
      { id: "di-14", recipe_id: "demo-3", name: "Broccoli florets", quantity: 4, unit: "cup", aisle: "Produce", notes: "", sort_order: 1 },
      { id: "di-15", recipe_id: "demo-3", name: "Honey", quantity: 2, unit: "tbsp", aisle: "Pantry", notes: "", sort_order: 2 },
      { id: "di-16", recipe_id: "demo-3", name: "Soy sauce", quantity: 2, unit: "tbsp", aisle: "Spices & Condiments", notes: "", sort_order: 3 },
      { id: "di-17", recipe_id: "demo-3", name: "Garlic", quantity: 3, unit: "clove", aisle: "Produce", notes: "minced", sort_order: 4 },
    ],
    cook_logs: [
      { id: "dl-4", recipe_id: "demo-3", cooked_at: daysAgo(25), notes: "Extra crispy broccoli" },
    ],
  },
];

export const DEMO_GROCERY: GroceryItem[] = [
  {
    id: "dg-1",
    name: "Paper towels",
    quantity: 1,
    unit: "pack",
    aisle: "Household",
    checked: false,
    source_recipes: [],
    created_at: daysAgo(1),
  },
];
