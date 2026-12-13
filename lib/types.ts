export interface Ingredient {
  amount?: string;
  unit?: string;
  item: string;
}

export interface Recipe {
  id: string;
  title: string;
  igUrl: string;
  ingredients: Ingredient[];
  steps: string[];
  stepFrames?: string[]; // base64 JPEG per step, aligned by index
  notes?: string;
  savedAt: string;
}

/** What the list screen needs: no frames, so it stays small however many recipes are saved. */
export interface RecipeSummary {
  id: string;
  title: string;
  igUrl: string;
  savedAt: string;
  ingredientCount: number;
  stepCount: number;
  hasThumb: boolean;
}
