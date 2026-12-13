import { NextResponse } from "next/server";
import { getRecipeSummaries } from "@/lib/kv";

export async function GET() {
  try {
    const recipes = await getRecipeSummaries();
    return NextResponse.json({ recipes });
  } catch {
    return NextResponse.json({ recipes: [] });
  }
}
