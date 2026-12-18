"use client";

import { RecipeForm } from "@/components/RecipeForm";
import { createRecipe } from "@/lib/data-store";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function NewRecipeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialImportUrl = searchParams.get("url") || undefined;

  return (
    <RecipeForm
      initialImportUrl={initialImportUrl}
      submitLabel="Save Recipe"
      onCancel={() => router.push("/")}
      onSubmit={async (data) => {
        const created = await createRecipe(data);
        router.push(`/recipes/${created.id}`);
      }}
    />
  );
}

export default function NewRecipePage() {
  return (
    <div className="space-y-4">
      <header className="flex items-center gap-2 pt-1">
        <Link
          href="/"
          className="w-10 h-10 rounded-2xl bg-white border border-stone-200 flex items-center justify-center text-stone-700"
          aria-label="Back to recipes"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-xl font-bold text-stone-900">New Recipe</h1>
      </header>

      <Suspense
        fallback={
          <div className="rounded-3xl bg-white border border-stone-200 p-6 text-center text-sm text-stone-400">
            Loading form…
          </div>
        }
      >
        <NewRecipeContent />
      </Suspense>
    </div>
  );
}
