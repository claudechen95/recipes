"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Recipe, Ingredient } from "@/lib/types";
import { isYouTube } from "@/lib/links";

// ── Lazy-loaded base64 image ──────────────────────────────────────────────────

function LazyFrame({ b64, alt, className }: { b64: string; alt: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); observer.disconnect(); } },
      { rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={className} style={{ aspectRatio: "16/9" }}>
      {visible && (
        <img
          src={`data:image/jpeg;base64,${b64}`}
          alt={alt}
          className="w-full h-full object-cover rounded-xl"
        />
      )}
    </div>
  );
}

// ── Recipe display components ─────────────────────────────────────────────────

function IngredientList({ ingredients }: { ingredients: Ingredient[] }) {
  return (
    <ul className="divide-y divide-gray-100">
      {ingredients.map((ing, i) => (
        <li key={i} className="flex items-baseline justify-between py-2.5 gap-3">
          <span className="text-sm">{ing.item}</span>
          {(ing.amount || ing.unit) && (
            <span className="text-sm text-gray-400 shrink-0">
              {[ing.amount, ing.unit].filter(Boolean).join(" ")}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

function StepList({ steps, stepFrames }: { steps: string[]; stepFrames?: string[] }) {
  return (
    <ol className="space-y-6">
      {steps.map((step, i) => {
        const frame = stepFrames?.[i];
        return (
          <li key={i}>
            {frame && (
              <LazyFrame
                b64={frame}
                alt={`Step ${i + 1}`}
                className="w-full rounded-xl overflow-hidden mb-3"
              />
            )}
            <div className="flex gap-3">
              <span className="text-xs font-bold text-gray-400 mt-0.5 shrink-0 w-5 text-right">
                {i + 1}
              </span>
              <p className="text-sm leading-relaxed">{step}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function VideoPlayer({ igUrl }: { igUrl: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    fetch(`/api/video?url=${encodeURIComponent(igUrl)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => live && setSrc(d.url))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [igUrl]);

  if (failed)
    return <p className="text-sm text-gray-400">Couldn&apos;t load the video. Use Watch original.</p>;
  if (!src)
    return (
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <span className="inline-block w-4 h-4 border-2 border-gray-300 border-t-black rounded-full animate-spin" />
        Loading video…
      </div>
    );
  return (
    <video
      src={src}
      controls
      playsInline
      preload="metadata"
      onError={() => setFailed(true)}
      className="w-full rounded-xl bg-black"
      style={{ maxHeight: "75vh" }}
    />
  );
}

export function RecipeView({ recipe }: { recipe: Recipe }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    const res = await fetch(`/api/recipes/${recipe.id}`, { method: "DELETE" });
    if (res.ok) router.replace("/");
    else setDeleting(false);
  }

  const hasVideo = !!recipe.igUrl && !isYouTube(recipe.igUrl);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-gray-100">
        <Link href="/" className="text-sm text-gray-400 mb-2 flex items-center gap-1">
          ← Back
        </Link>
        <h2 className="text-lg font-bold leading-snug">{recipe.title}</h2>
        <p className="text-xs text-gray-400 mt-0.5">
          {recipe.ingredients.length} ingredients · {recipe.steps.length} steps · {recipe.savedAt}
        </p>
      </div>

      {/* Content: video, ingredients, steps in one scroll */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-8">
        {hasVideo && <VideoPlayer igUrl={recipe.igUrl} />}
        <section>
          <h3 className="text-base font-bold mb-1">Ingredients</h3>
          <IngredientList ingredients={recipe.ingredients} />
        </section>
        <section>
          <h3 className="text-base font-bold mb-3">Steps</h3>
          <StepList steps={recipe.steps} stepFrames={recipe.stepFrames} />
        </section>
        {recipe.notes && (
          <div className="bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 text-sm text-amber-800">
            <span className="font-medium">Notes: </span>
            {recipe.notes}
          </div>
        )}
      </div>

      <div className="px-4 pb-6 pt-3 border-t border-gray-100 space-y-3">
          {recipe.igUrl && (
            <a
              href={recipe.igUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full bg-black text-white py-3 rounded-xl text-sm font-semibold text-center"
            >
              Watch original
            </a>
          )}
          <button onClick={handleDelete} disabled={deleting} className="w-full text-sm text-red-500 py-1 disabled:opacity-40">
            {deleting ? "Deleting…" : "Delete"}
          </button>
      </div>
    </div>
  );
}
