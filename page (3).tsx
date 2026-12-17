"use client";

import { RecipeForm } from "@/components/RecipeForm";
import { fetchRecipeById, updateRecipe } from "@/lib/data-store";
import { Recipe } from "@/lib/types";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function EditRecipePage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params.id || "");
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    fetchRecipeById(id)
      .then((r) => {
        if (mounted) setRecipe(r);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [id]);

  if (loading) {
    return <div className="h-48 bg-white rounded-3xl animate-pulse mt-4" />;
  }

  if (!recipe) {
    return (
      <div className="bg-white rounded-3xl p-8 text-center mt-4">
        <p className="text-sm text-stone-600">Recipe not found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <header className="flex items-center gap-2 pt-1">
        <Link
          href={`/recipes/${recipe.id}`}
          className="w-10 h-10 rounded-2xl bg-white border border-stone-200 flex items-center justify-center text-stone-700"
          aria-label="Back to recipe"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-xl font-bold text-stone-900">Edit Recipe</h1>
      </header>

      <RecipeForm
        initial={recipe}
        submitLabel="Save Changes"
        onCancel={() => router.push(`/recipes/${recipe.id}`)}
        onSubmit={async (data) => {
          await updateRecipe(recipe.id, data);
          router.push(`/recipes/${recipe.id}`);
        }}
      />
    </div>
  );
}
