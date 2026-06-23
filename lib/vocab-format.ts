// Pure vocab helpers — no server-only deps, so these are safe to import from
// client components. Keep anything that touches Firebase/`next/headers` in
// lib/vocab.ts instead; importing that into the browser bundle breaks the build.

/** Collapse a free-form part-of-speech string to a single lowercase token. */
export function normalizePos(pos: string): string {
  const p = pos.trim().toLowerCase();
  if (p === "noun" || p === "verb" || p === "adjective" || p === "adverb") return p;
  const token = p.split(/[^a-z]/)[0];
  return token || "noun";
}
