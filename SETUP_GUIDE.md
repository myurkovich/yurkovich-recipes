# Our Kitchen — Setup Guide (Supabase + Vercel + iPhone)

This is a ready-to-deploy Next.js 15 + Supabase PWA built for shared household recipe management on iPhones.

## Step 1: Set Up Supabase (2 minutes)

1. Go to [supabase.com](https://supabase.com) and click **New Project** (e.g., name it `household-recipes`).
2. Once the project finishes initializing, open **SQL Editor** in the left sidebar.
3. Click **New Query**, paste the entire contents of `supabase/schema.sql`, and click **Run**.
   - This creates all 5 tables (`recipes`, `recipe_ingredients`, `cook_logs`, `grocery_items`, `household_settings`), enables Row Level Security, and adds 4 starter recipes so you can test right away.
4. Go to **Project Settings → API** and copy:
   - **Project URL** (`https://xxxxx.supabase.co`)
   - **anon / public key**

## Step 2: Deploy to Vercel (2 minutes)

1. Create a new GitHub repository (e.g., `household-recipes`) and upload/push the unzipped files from this folder.
2. Go to [vercel.com/new](https://vercel.com/new) and import that GitHub repository.
3. Expand **Environment Variables** and add:
   - `NEXT_PUBLIC_SUPABASE_URL` = your Supabase Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your Supabase anon public key
   - `NEXT_PUBLIC_HOUSEHOLD_PIN` *(optional)* = a 4–6 digit PIN (e.g., `2468`) if you want a simple lock screen without managing email/password logins.
4. Click **Deploy**.

## Step 3: Install on Both iPhones (30 seconds)

1. Open your Vercel URL in **Safari** on your iPhone (and your wife's iPhone).
2. Tap the **Share** button (square with up arrow) at the bottom of Safari.
3. Scroll down and tap **Add to Home Screen** → **Add**.
4. Open the **Recipes** icon from your Home Screen — it launches full-screen like a native iOS app.
5. Open the **Stats** tab → **Household Settings** at the bottom to customize your two names (used for His & Hers star ratings).
