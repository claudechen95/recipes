import { notFound } from "next/navigation";
import { getRecipe } from "@/lib/kv";
import { RecipeView } from "@/app/recipe-view";

export const dynamic = "force-dynamic";

export default async function RecipePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const recipe = await getRecipe(id).catch(() => null);
  if (!recipe) notFound();
  return (
    <div className="max-w-lg mx-auto h-[100dvh] overflow-hidden">
      <RecipeView recipe={recipe} />
    </div>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const recipe = await getRecipe(id).catch(() => null);
  return { title: recipe ? `${recipe.title} · Cook` : "Cook" };
}
