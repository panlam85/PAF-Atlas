/**
 * cors.ts — CORS helpers for the Atlas Worker.
 *
 * Allowed origins:
 *   - ATLAS_ORIGIN env var — one origin or comma-separated list
 *     e.g. "https://periklean-athens-atlas.pages.dev,https://example.com"
 *   - http://localhost:5173  (Vite dev)
 *   - http://127.0.0.1:5173 (Vite dev — some browsers treat differently)
 *   - http://localhost:4173  (Vite preview)
 *   - http://127.0.0.1:4173 (Vite preview)
 */

const DEV_ORIGINS = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173"
]);

export function getAllowedOrigin(
  requestOrigin: string | null,
  atlasOrigin: string | undefined
): string | null {
  if (!requestOrigin) return null;
  if (DEV_ORIGINS.has(requestOrigin)) return requestOrigin;
  if (atlasOrigin) {
    const allowed = new Set(atlasOrigin.split(",").map(s => s.trim()).filter(Boolean));
    if (allowed.has(requestOrigin)) return requestOrigin;
  }
  return null;
}

export function corsHeaders(origin: string): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin"
  };
}

export function handlePreflight(origin: string | null, atlasOrigin: string | undefined): Response | null {
  const allowed = getAllowedOrigin(origin, atlasOrigin);
  if (!allowed) return null;
  return new Response(null, {
    status: 204,
    headers: corsHeaders(allowed)
  });
}
