import { getRecipe } from "@/lib/kv";

// GET /api/recipes/<id>/thumb -> the recipe's first frame as a JPEG, cached by the browser.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const frame = (await getRecipe(id).catch(() => null))?.stepFrames?.[0];
  if (!frame) return new Response(null, { status: 404 });
  return new Response(Buffer.from(frame, "base64"), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=31536000, immutable" },
  });
}
