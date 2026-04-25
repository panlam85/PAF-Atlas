/**
 * health.ts — GET /api/health handler.
 *
 * Returns whether the required secrets are populated, without exposing their values.
 * Use this to verify deployment before testing the full propose flow.
 */

import type { Env } from "./auth";
import { getAllowedOrigin, corsHeaders } from "./cors";

export function handleHealth(request: Request, env: Env): Response {
  const origin = request.headers.get("Origin");
  const allowed = getAllowedOrigin(origin, env.ATLAS_ORIGIN);

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(allowed ? corsHeaders(allowed) : {})
  };

  return new Response(
    JSON.stringify({
      ok: true,
      app_id_present: Boolean(env.GITHUB_APP_ID),
      installation_id_present: Boolean(env.GITHUB_APP_INSTALLATION_ID),
      private_key_present: Boolean(env.GITHUB_APP_PRIVATE_KEY),
      repo_present: Boolean(env.ATLAS_REPO)
    }),
    { status: 200, headers }
  );
}
