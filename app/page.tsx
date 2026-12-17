"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import type { RecipeSummary } from "@/lib/types";
import { findVideoLink } from "@/lib/links";

// ── Add form ────────────────────────────────────────────────────────────

// Pull the first Instagram or YouTube link out of whatever was pasted or shared.
function findPostLink(text: string): string | null {
  return findVideoLink(text);
}

function AddForm({ onQueued }: { onQueued: () => void }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // The server does the work in the background, so this returns right away.
  async function queue(link: string) {
    setBusy(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: link }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Couldn't add that link.");
      setUrl("");
      onQueued();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void queue(findPostLink(url) ?? url);
  }

  // Opened from a share (Shortcut, share sheet): /?url=<link> adds it straight away.
  const shared = useRef(false);
  useEffect(() => {
    if (shared.current) return;
    const q = new URLSearchParams(window.location.search);
    const link = findPostLink([q.get("url"), q.get("text"), q.get("title")].join(" "));
    if (!link) return;
    shared.current = true;
    window.history.replaceState(null, "", window.location.pathname);
    void queue(link);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="px-4 pt-5 pb-3">
      <h1 className="text-2xl font-bold">Cook</h1>
      <p className="text-gray-500 text-sm mt-1">Turn any Instagram or YouTube cooking video into a recipe.</p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://www.instagram.com/reel/..."
          className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-black"
          disabled={busy}
          required
        />
        <button
          type="submit"
          disabled={busy}
          className="w-full bg-black text-white py-3 rounded-xl text-sm font-semibold disabled:opacity-40"
        >
          {busy ? "Adding…" : "Add Recipe"}
        </button>
      </form>

      {errorMsg && (
        <div className="mt-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          {errorMsg}
        </div>
      )}
    </div>
  );
}

// ── Home ───────────────────────────────────────────────────────────────────────

export default function Home() {
  const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState<
    { id: string; url: string; status: "working" | "error"; error?: string; attempts: number; retrying?: boolean }[]
  >([]);
  const [maxTries, setMaxTries] = useState(10);

  async function load() {
    try {
      const [r, j] = await Promise.all([
        fetch("/api/recipes", { cache: "no-store" }).then((x) => x.json()),
        fetch("/api/jobs", { cache: "no-store" }).then((x) => x.json()),
      ]);
      setRecipes(r.recipes ?? []);
      setJobs(j.jobs ?? []);
      if (j.max) setMaxTries(j.max);
    } catch {}
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  // Recipes shared from another app finish in the background; check back while any are working.
  const working = jobs.some((j) => j.status === "working" || j.retrying);
  useEffect(() => {
    if (!working) return;
    const t = setInterval(() => void load(), 5000);
    return () => clearInterval(t);
  }, [working]);

  async function dismissJob(id: string) {
    setJobs((prev) => prev.filter((j) => j.id !== id));
    await fetch(`/api/jobs/${id}`, { method: "DELETE" });
  }

  return (
    <div className="max-w-lg mx-auto min-h-[100dvh]">
      <AddForm onQueued={() => void load()} />
      <div className="px-4 pt-2 pb-2">
        <h2 className="text-xl font-bold">My Recipes</h2>
      </div>
      {loading && (
        <ul className="divide-y divide-gray-100 px-4">
          {[1, 2, 3].map((i) => (
            <li key={i} className="flex items-center gap-3 py-3">
              <div className="w-16 h-16 rounded-xl bg-gray-100 shrink-0 animate-pulse" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-100 rounded animate-pulse w-3/4" />
                <div className="h-3 bg-gray-100 rounded animate-pulse w-1/2" />
              </div>
            </li>
          ))}
        </ul>
      )}
      {!loading && recipes.length === 0 && jobs.length === 0 && (
        <p className="text-gray-400 text-sm text-center py-10">No saved recipes yet.</p>
      )}
      {jobs.length > 0 && (
        <ul className="px-4 pb-2 space-y-2">
          {jobs.map((j) => {
            const final = j.status === "error" && !j.retrying;
            return (
              <li
                key={j.id}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm ${
                  final ? "bg-red-50 text-red-700" : "bg-gray-50 text-gray-600"
                }`}
              >
                {!final && (
                  <span className="inline-block w-4 h-4 border-2 border-gray-300 border-t-black rounded-full animate-spin shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {final
                      ? "Couldn't add a recipe"
                      : j.retrying
                        ? `Hit a snag, retrying (try ${j.attempts} of ${maxTries})…`
                        : j.attempts > 1
                          ? `Adding a recipe (try ${j.attempts} of ${maxTries})…`
                          : "Adding a recipe…"}
                  </p>
                  <p className="text-xs opacity-70 truncate">{j.status === "error" ? j.error : j.url}</p>
                </div>
                {final && (
                  <button onClick={() => dismissJob(j.id)} className="text-xs underline shrink-0">
                    Dismiss
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <ul className="divide-y divide-gray-100 px-4">
        {recipes.map((r) => {
          return (
            <li key={r.id}>
              <Link href={`/recipes/${r.id}`} className="w-full flex items-center gap-3 py-3 text-left">
                {r.hasThumb ? (
                  <img
                    src={`/api/recipes/${r.id}/thumb`}
                    alt=""
                    loading="lazy"
                    className="w-16 h-16 rounded-xl object-cover shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-gray-100 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium leading-snug">{r.title}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {r.ingredientCount} ingredients · {r.stepCount} steps · {r.savedAt}
                  </p>
                </div>
                <span className="text-gray-300 shrink-0">›</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
