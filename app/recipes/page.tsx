import { redirect } from "next/navigation";

// /recipes is the list, which lives on the home screen's Recipes tab.
export default function RecipesIndex() {
  redirect("/?tab=recipes");
}
