-- ============================================================
-- Household Recipes App - Supabase Schema & Starter Seed
-- Paste this entire file into Supabase -> SQL Editor -> Run
-- ============================================================

create extension if not exists pgcrypto;

-- 1. Recipes table
create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  meal_type text not null default 'Dinner',
  protein text not null default 'Other',
  prep_minutes integer not null default 15,
  cook_minutes integer not null default 25,
  servings integer not null default 4,
  instructions jsonb not null default '[]'::jsonb,
  tags text[] not null default '{}',
  image_url text,
  source_url text,
  created_by text,
  rating_partner_a integer check (rating_partner_a is null or (rating_partner_a between 1 and 5)),
  rating_partner_b integer check (rating_partner_b is null or (rating_partner_b between 1 and 5)),
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Structured ingredients per recipe
create table if not exists public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  name text not null,
  quantity numeric,
  unit text not null default '',
  aisle text not null default 'Pantry',
  notes text,
  sort_order integer not null default 0
);

create index if not exists idx_recipe_ingredients_recipe_id
  on public.recipe_ingredients(recipe_id);

-- 3. Cook history log (tracks frequency & last-cooked date for stats + randomizer)
create table if not exists public.cook_logs (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  cooked_at timestamptz not null default now(),
  notes text
);

create index if not exists idx_cook_logs_recipe_id
  on public.cook_logs(recipe_id);

create index if not exists idx_cook_logs_cooked_at
  on public.cook_logs(cooked_at desc);

-- 4. Shared grocery list
create table if not exists public.grocery_items (
  id uuid primary key default gen_random_uuid(),
  list_code text not null default 'default',
  name text not null,
  quantity numeric,
  unit text not null default '',
  aisle text not null default 'Pantry',
  checked boolean not null default false,
  source_recipes text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists idx_grocery_items_list_code
  on public.grocery_items(list_code);

-- 5. Household settings (single-row config for partner names)
create table if not exists public.household_settings (
  id integer primary key default 1 check (id = 1),
  household_name text not null default 'Our Kitchen',
  partner_a_name text not null default 'Husband',
  partner_b_name text not null default 'Wife',
  updated_at timestamptz not null default now()
);

insert into public.household_settings (id, household_name, partner_a_name, partner_b_name)
values (1, 'Our Kitchen', 'Husband', 'Wife')
on conflict (id) do nothing;

-- 6. Shared learned grocery aisle mappings (remembers custom items for all users)
create table if not exists public.item_aisles (
  normalized_name text primary key,
  aisle text not null,
  updated_at timestamptz not null default now()
);

-- Updated_at trigger for recipes
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_recipes_updated_at on public.recipes;
create trigger trg_recipes_updated_at
  before update on public.recipes
  for each row execute function public.set_updated_at();

-- Enable Row Level Security (open to anon key for frictionless household PWA;
-- pair with NEXT_PUBLIC_HOUSEHOLD_PIN in Vercel env vars for privacy)
alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.cook_logs enable row level security;
alter table public.grocery_items enable row level security;
alter table public.household_settings enable row level security;
alter table public.item_aisles enable row level security;

drop policy if exists "Household full access recipes" on public.recipes;
create policy "Household full access recipes" on public.recipes
  for all using (true) with check (true);

drop policy if exists "Household full access recipe_ingredients" on public.recipe_ingredients;
create policy "Household full access recipe_ingredients" on public.recipe_ingredients
  for all using (true) with check (true);

drop policy if exists "Household full access cook_logs" on public.cook_logs;
create policy "Household full access cook_logs" on public.cook_logs
  for all using (true) with check (true);

drop policy if exists "Household full access grocery_items" on public.grocery_items;
create policy "Household full access grocery_items" on public.grocery_items
  for all using (true) with check (true);

drop policy if exists "Household full access household_settings" on public.household_settings;
create policy "Household full access household_settings" on public.household_settings
  for all using (true) with check (true);

drop policy if exists "Household full access item_aisles" on public.item_aisles;
create policy "Household full access item_aisles" on public.item_aisles
  for all using (true) with check (true);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table
  public.recipes,
  public.recipe_ingredients,
  public.cook_logs,
  public.grocery_items,
  public.household_settings,
  public.item_aisles
to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- ============================================================
-- Optional Starter Seed (only inserts if recipes table is empty)
-- You can delete or edit these anytime inside the app.
-- ============================================================
do $$
declare
  r1 uuid;
  r2 uuid;
  r3 uuid;
  r4 uuid;
begin
  if not exists (select 1 from public.recipes limit 1) then
    insert into public.recipes (
      title, description, meal_type, protein, prep_minutes, cook_minutes, servings,
      instructions, tags, rating_partner_a, rating_partner_b, is_favorite
    ) values (
      'Garlic Butter Chicken Skillet',
      'Juicy seared chicken breasts finished in a quick garlic herb pan sauce.',
      'Dinner', 'Chicken', 10, 20, 4,
      '[
        "Pat chicken breasts dry and season both sides with salt, pepper, and Italian seasoning.",
        "Heat olive oil in a large skillet over medium-high heat. Sear chicken 5-6 minutes per side until golden and 165°F internal.",
        "Transfer chicken to a plate. Lower heat to medium and melt butter in the same skillet.",
        "Sauté minced garlic for 30 seconds until fragrant, then pour in chicken broth and scrape up browned bits.",
        "Simmer 2-3 minutes until slightly reduced, stir in lemon juice, and return chicken to coat before serving."
      ]'::jsonb,
      array['Quick', 'One-Pan', 'High-Protein'],
      5, 5, true
    ) returning id into r1;

    insert into public.recipe_ingredients (recipe_id, name, quantity, unit, aisle, notes, sort_order) values
      (r1, 'Chicken breast', 1.5, 'lb', 'Meat & Seafood', 'boneless, skinless', 0),
      (r1, 'Garlic', 4, 'clove', 'Produce', 'minced', 1),
      (r1, 'Butter', 3, 'tbsp', 'Dairy & Eggs', 'unsalted', 2),
      (r1, 'Chicken broth', 0.5, 'cup', 'Pantry', '', 3),
      (r1, 'Lemon', 1, 'whole', 'Produce', 'juiced', 4),
      (r1, 'Olive oil', 1, 'tbsp', 'Pantry', '', 5),
      (r1, 'Italian seasoning', 1, 'tsp', 'Spices & Condiments', '', 6);

    insert into public.recipes (
      title, description, meal_type, protein, prep_minutes, cook_minutes, servings,
      instructions, tags, rating_partner_a, rating_partner_b, is_favorite
    ) values (
      'Weeknight Beef Tacos',
      'Classic seasoned ground beef tacos with crisp toppings in 20 minutes.',
      'Dinner', 'Beef', 10, 15, 4,
      '[
        "Brown ground beef in a skillet over medium-high heat, breaking it up as it cooks. Drain excess fat.",
        "Stir in taco seasoning and 1/2 cup water; simmer 5 minutes until thickened.",
        "Warm tortillas in a dry skillet or wrapped in a damp paper towel in the microwave.",
        "Assemble tacos with beef, shredded cheddar, diced tomatoes, lettuce, and salsa."
      ]'::jsonb,
      array['Quick', 'Kid-Friendly', 'Mexican'],
      5, 4, true
    ) returning id into r2;

    insert into public.recipe_ingredients (recipe_id, name, quantity, unit, aisle, notes, sort_order) values
      (r2, 'Ground beef', 1, 'lb', 'Meat & Seafood', '85/15 or 90/10', 0),
      (r2, 'Flour tortillas', 8, 'whole', 'Bakery', 'taco size', 1),
      (r2, 'Shredded cheddar cheese', 1, 'cup', 'Dairy & Eggs', '', 2),
      (r2, 'Taco seasoning', 1, 'packet', 'Spices & Condiments', '', 3),
      (r2, 'Roma tomatoes', 2, 'whole', 'Produce', 'diced', 4),
      (r2, 'Shredded lettuce', 2, 'cup', 'Produce', '', 5),
      (r2, 'Salsa', 0.5, 'cup', 'Pantry', '', 6);

    insert into public.recipes (
      title, description, meal_type, protein, prep_minutes, cook_minutes, servings,
      instructions, tags, rating_partner_a, rating_partner_b, is_favorite
    ) values (
      'Sheet Pan Honey Garlic Salmon',
      'Flaky roasted salmon and tender broccoli glazed in sweet-savory honey garlic sauce.',
      'Dinner', 'Seafood', 10, 18, 2,
      '[
        "Preheat oven to 400°F and line a sheet pan with parchment paper.",
        "Toss broccoli florets with olive oil, salt, and pepper on one side of the pan.",
        "Whisk together honey, soy sauce, minced garlic, and a squeeze of lemon.",
        "Place salmon fillets on the pan, brush generously with glaze, and bake 14-16 minutes until salmon flakes easily."
      ]'::jsonb,
      array['Healthy', 'Sheet-Pan', 'Quick'],
      4, 5, true
    ) returning id into r3;

    insert into public.recipe_ingredients (recipe_id, name, quantity, unit, aisle, notes, sort_order) values
      (r3, 'Salmon fillets', 1, 'lb', 'Meat & Seafood', '2 fillets', 0),
      (r3, 'Broccoli florets', 4, 'cup', 'Produce', '', 1),
      (r3, 'Honey', 2, 'tbsp', 'Pantry', '', 2),
      (r3, 'Soy sauce', 2, 'tbsp', 'Spices & Condiments', '', 3),
      (r3, 'Garlic', 3, 'clove', 'Produce', 'minced', 4),
      (r3, 'Olive oil', 1, 'tbsp', 'Pantry', '', 5);

    insert into public.recipes (
      title, description, meal_type, protein, prep_minutes, cook_minutes, servings,
      instructions, tags, rating_partner_a, rating_partner_b, is_favorite
    ) values (
      'Creamy Tomato Basil Pasta',
      'Comforting weeknight rigatoni in a velvety garlic-parmesan tomato cream sauce.',
      'Dinner', 'Vegetarian', 10, 20, 4,
      '[
        "Boil rigatoni in well-salted water until al dente. Reserve 1/2 cup pasta water before draining.",
        "Sauté diced onion and garlic in olive oil over medium heat until softened, about 4 minutes.",
        "Stir in crushed tomatoes and simmer 8 minutes. Reduce heat to low and stir in heavy cream and parmesan.",
        "Toss drained pasta into the sauce with torn fresh basil, loosening with pasta water as needed."
      ]'::jsonb,
      array['Comfort', 'Pasta', 'Italian'],
      4, 4, false
    ) returning id into r4;

    insert into public.recipe_ingredients (recipe_id, name, quantity, unit, aisle, notes, sort_order) values
      (r4, 'Rigatoni pasta', 1, 'lb', 'Pantry', '', 0),
      (r4, 'Crushed tomatoes', 28, 'oz', 'Pantry', '1 large can', 1),
      (r4, 'Heavy cream', 0.5, 'cup', 'Dairy & Eggs', '', 2),
      (r4, 'Parmesan cheese', 0.75, 'cup', 'Dairy & Eggs', 'grated', 3),
      (r4, 'Yellow onion', 1, 'whole', 'Produce', 'diced', 4),
      (r4, 'Garlic', 3, 'clove', 'Produce', 'minced', 5),
      (r4, 'Fresh basil', 0.5, 'cup', 'Produce', 'torn', 6);

    insert into public.cook_logs (recipe_id, cooked_at, notes) values
      (r1, now() - interval '3 days', 'Paired with roasted potatoes'),
      (r1, now() - interval '18 days', 'Great weeknight dinner'),
      (r2, now() - interval '6 days', 'Taco Tuesday'),
      (r3, now() - interval '25 days', 'Extra crispy broccoli');
  end if;
end $$;
